package com.fruitvision.agent.mobile_agent

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import android.os.Build
import android.util.Log
import android.view.accessibility.AccessibilityEvent

class FruitSwipeAccessibilityService : AccessibilityService() {

    companion object {
        private const val TAG = "FruitSwipeAccess"
        var instance: FruitSwipeAccessibilityService? = null
            private set

        fun isServiceRunning(): Boolean = instance != null

        fun dispatchSwipe(startX: Float, startY: Float, endX: Float, endY: Float, durationMs: Long = 65): Boolean {
            val service = instance ?: run {
                Log.w(TAG, "dispatchSwipe failed: service instance is null")
                return false
            }
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return false

            val path = Path().apply {
                moveTo(startX, startY)
                lineTo(endX, endY)
            }

            val stroke = GestureDescription.StrokeDescription(path, 0, durationMs.coerceAtLeast(30))
            val gesture = GestureDescription.Builder().addStroke(stroke).build()
            
            return service.dispatchGesture(gesture, object : GestureResultCallback() {
                override fun onCompleted(gestureDescription: GestureDescription?) {
                    Log.d(TAG, "Swipe completed successfully ($startX,$startY -> $endX,$endY)")
                }
                override fun onCancelled(gestureDescription: GestureDescription?) {
                    Log.w(TAG, "Swipe cancelled")
                }
            }, null)
        }

        fun dispatchMultiPointSwipe(points: List<Pair<Float, Float>>, durationMs: Long = 85): Boolean {
            val service = instance ?: return false
            if (points.size < 2 || Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return false

            val path = Path().apply {
                moveTo(points[0].first, points[0].second)
                for (i in 1 until points.size) {
                    lineTo(points[i].first, points[i].second)
                }
            }

            val stroke = GestureDescription.StrokeDescription(path, 0, durationMs.coerceAtLeast(40))
            val gesture = GestureDescription.Builder().addStroke(stroke).build()
            return service.dispatchGesture(gesture, null, null)
        }

        fun dispatchSimultaneousSwipes(swipes: List<FloatArray>, durationMs: Long = 30): Boolean {
            val service = instance ?: return false
            if (swipes.isEmpty() || Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return false

            val builder = GestureDescription.Builder()
            for (s in swipes) {
                if (s.size == 4) { // startX, startY, endX, endY
                    val path = Path().apply {
                        moveTo(s[0], s[1])
                        lineTo(s[2], s[3])
                    }
                    val stroke = GestureDescription.StrokeDescription(path, 0, durationMs.coerceAtLeast(1))
                    builder.addStroke(stroke)
                }
            }
            return service.dispatchGesture(builder.build(), null, null)
        }

        fun dispatchSimultaneousPaths(clusters: List<List<Pair<Float, Float>>>): Boolean {
            val service = instance ?: return false
            if (clusters.isEmpty() || Build.VERSION.SDK_INT < Build.VERSION_CODES.N) return false

            val builder = GestureDescription.Builder()
            val maxClusters = minOf(clusters.size, 10)
            for (i in 0 until maxClusters) {
                val cluster = clusters[i]
                if (cluster.size < 2) continue
                
                val path = Path().apply {
                    moveTo(cluster[0].first, cluster[0].second)
                    for (i in 1 until cluster.size) {
                        lineTo(cluster[i].first, cluster[i].second)
                    }
                }
                
                var totalDist = 0f
                for (i in 1 until cluster.size) {
                    totalDist += Math.hypot(
                        (cluster[i].first - cluster[i-1].first).toDouble(),
                        (cluster[i].second - cluster[i-1].second).toDouble()
                    ).toFloat()
                }
                
                val durationMs = (totalDist / 12f).toLong().coerceIn(35L, 120L)
                val stroke = GestureDescription.StrokeDescription(path, 0, durationMs)
                builder.addStroke(stroke)
            }
            
            return try {
                service.dispatchGesture(builder.build(), null, null)
            } catch (e: Exception) {
                Log.e(TAG, "Failed to dispatch simultaneous paths", e)
                false
            }
        }

        private var lastContinuousStroke: GestureDescription.StrokeDescription? = null
        private var isChasing = false
        private var lastX = -1f
        private var lastY = -1f

        fun updateChasingSwipe(points: List<Pair<Float, Float>>) {
            val service = instance ?: return
            if (points.isEmpty()) return
            
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
                dispatchMultiPointSwipe(points, 50L)
                return
            }

            val path = Path()
            var startIdx = 0
            
            if (lastContinuousStroke == null || !isChasing) {
                path.moveTo(points[0].first, points[0].second)
                if (points.size == 1) {
                    path.lineTo(points[0].first + 1f, points[0].second + 1f)
                } else {
                    startIdx = 1
                    path.lineTo(points[1].first, points[1].second)
                }
            } else {
                path.moveTo(lastX, lastY)
            }

            for (i in startIdx until points.size) {
                path.lineTo(points[i].first, points[i].second)
            }

            var totalDist = 0f
            var currX = if (isChasing) lastX else points[0].first
            var currY = if (isChasing) lastY else points[0].second
            
            // Check if distance from last point is too large (indicating a new fruit far away)
            val distFromLast = Math.hypot((points[0].first - currX).toDouble(), (points[0].second - currY).toDouble()).toFloat()
            if (isChasing && distFromLast > 400f) {
                // Too far to continue seamlessly, break the stroke
                isChasing = false
                lastContinuousStroke = null
                path.reset()
                path.moveTo(points[0].first, points[0].second)
                if (points.size == 1) {
                    path.lineTo(points[0].first + 1f, points[0].second + 1f)
                } else {
                    startIdx = 1
                    path.lineTo(points[1].first, points[1].second)
                }
                currX = points[0].first
                currY = points[0].second
            }

            for (i in startIdx until points.size) {
                val p = points[i]
                totalDist += Math.hypot((p.first - currX).toDouble(), (p.second - currY).toDouble()).toFloat()
                currX = p.first
                currY = p.second
            }
            if (totalDist < 5f && isChasing) return // Ignore micro-movements
            
            val duration = (totalDist / 10f).toLong().coerceIn(40L, 120L) // slightly increased min duration
            
            try {
                if (lastContinuousStroke == null || !isChasing) {
                    val stroke = GestureDescription.StrokeDescription(path, 0, duration, true)
                    val gesture = GestureDescription.Builder().addStroke(stroke).build()
                    service.dispatchGesture(gesture, null, null)
                    lastContinuousStroke = stroke
                    isChasing = true
                } else {
                    val nextStroke = lastContinuousStroke!!.continueStroke(path, 0, duration, true)
                    val gesture = GestureDescription.Builder().addStroke(nextStroke).build()
                    service.dispatchGesture(gesture, null, null)
                    lastContinuousStroke = nextStroke
                }
                lastX = points.last().first
                lastY = points.last().second
            } catch (e: Exception) {
                Log.e(TAG, "Chasing swipe error", e)
                isChasing = false
                lastContinuousStroke = null
            }
        }

        fun stopChasingSwipe() {
            if (!isChasing || lastContinuousStroke == null || lastX < 0) return
            val service = instance ?: return
            
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                try {
                    val path = Path()
                    path.moveTo(lastX, lastY)
                    path.lineTo(lastX + 1f, lastY + 1f) // Lift finger
                    
                    val nextStroke = lastContinuousStroke!!.continueStroke(path, 0, 10L, false)
                    val gesture = GestureDescription.Builder().addStroke(nextStroke).build()
                    service.dispatchGesture(gesture, null, null)
                } catch (e: Exception) {
                    Log.e(TAG, "Stop chasing error", e)
                }
            }
            
            isChasing = false
            lastContinuousStroke = null
            lastX = -1f
            lastY = -1f
        }
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
        Log.i(TAG, "FruitSwipeAccessibilityService connected and ready!")
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}

    override fun onInterrupt() {
        Log.w(TAG, "FruitSwipeAccessibilityService interrupted")
    }

    override fun onDestroy() {
        super.onDestroy()
        if (instance == this) {
            instance = null
        }
        Log.i(TAG, "FruitSwipeAccessibilityService destroyed")
    }
}
