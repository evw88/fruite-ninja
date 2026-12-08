package com.fruitvision.agent.mobile_agent

import android.graphics.PointF
import kotlin.math.max
import kotlin.math.min

class ObjectTracker(
    private val maxFramesMissing: Int = 3,
    private val iouThreshold: Float = 0.25f,
    private val emaAlpha: Float = 0.6f
) {
    data class TrackedObject(
        val id: Int,
        var x: Float,
        var y: Float,
        var w: Float,
        var h: Float,
        val cls: Int,
        var framesMissing: Int = 0,
        var alreadySliced: Boolean = false,
        var rawX: Float = x,
        var rawY: Float = y
    ) {
        val position: PointF get() = PointF(rawX, rawY) // Use raw for actual slicing position
    }

    private var nextId = 1
    private val tracks = mutableListOf<TrackedObject>()

    fun update(detections: List<FloatingOverlayService.Detection>): List<TrackedObject> {
        // Increment frames missing for all existing tracks
        tracks.forEach { it.framesMissing++ }

        val unmatchedDetections = detections.toMutableList()
        val matchedTracks = mutableSetOf<TrackedObject>()

        // Greedy matching based on IoU
        for (det in detections) {
            var bestTrack: TrackedObject? = null
            var bestIou = iouThreshold

            for (track in tracks) {
                if (matchedTracks.contains(track) || track.cls != det.cls) continue

                val iou = computeIoU(det, track)
                if (iou > bestIou) {
                    bestIou = iou
                    bestTrack = track
                }
            }

            if (bestTrack != null) {
                // Apply EMA for smoothing (reduce jitter) on tracker coordinates
                bestTrack.x = emaAlpha * det.x + (1f - emaAlpha) * bestTrack.x
                bestTrack.y = emaAlpha * det.y + (1f - emaAlpha) * bestTrack.y
                bestTrack.rawX = det.x
                bestTrack.rawY = det.y
                bestTrack.w = det.w
                bestTrack.h = det.h
                bestTrack.framesMissing = 0
                
                matchedTracks.add(bestTrack)
                unmatchedDetections.remove(det)
            }
        }

        // Add new tracks
        for (det in unmatchedDetections) {
            tracks.add(TrackedObject(nextId++, det.x, det.y, det.w, det.h, det.cls, rawX = det.x, rawY = det.y))
        }

        // Remove old tracks
        tracks.removeAll { it.framesMissing > maxFramesMissing }

        return tracks.toList()
    }
    
    fun markSliced(trackId: Int) {
        tracks.find { it.id == trackId }?.alreadySliced = true
    }

    private fun computeIoU(det: FloatingOverlayService.Detection, track: TrackedObject): Float {
        val x1_min = det.x - det.w / 2f
        val x1_max = det.x + det.w / 2f
        val y1_min = det.y - det.h / 2f
        val y1_max = det.y + det.h / 2f

        val x2_min = track.x - track.w / 2f
        val x2_max = track.x + track.w / 2f
        val y2_min = track.y - track.h / 2f
        val y2_max = track.y + track.h / 2f

        val interX_min = max(x1_min, x2_min)
        val interY_min = max(y1_min, y2_min)
        val interX_max = min(x1_max, x2_max)
        val interY_max = min(y1_max, y2_max)

        val interArea = max(0f, interX_max - interX_min) * max(0f, interY_max - interY_min)
        val area1 = det.w * det.h
        val area2 = track.w * track.h

        val union = area1 + area2 - interArea
        if (union <= 0f) return 0f
        return interArea / union
    }
}
