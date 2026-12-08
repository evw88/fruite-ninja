package com.fruitvision.agent.mobile_agent

import android.content.Context
import android.graphics.*
import android.view.MotionEvent
import android.view.View

class TouchAreaConfigView(context: Context) : View(context) {

    // The safe zone defined in percentages (0.0 to 1.0) of the view width/height.
    var safeZonePercent: RectF = RectF(0.2f, 0.2f, 0.8f, 0.8f)

    private var activeRect: RectF = RectF()
    private val paintBorder = Paint().apply {
        color = Color.GREEN
        style = Paint.Style.STROKE
        strokeWidth = 8f
    }
    private val paintCorner = Paint().apply {
        color = Color.parseColor("#A855F7")
        style = Paint.Style.FILL
    }
    private val paintDim = Paint().apply {
        color = Color.parseColor("#88000000") // Semi-transparent black
        style = Paint.Style.FILL
    }

    private var draggingMode = 0 // 0=none, 1=topleft, 2=topright, 3=bottomleft, 4=bottomright, 5=center
    private var lastTouchX = 0f
    private var lastTouchY = 0f
    private val cornerRadius = 40f

    override fun onSizeChanged(w: Int, h: Int, oldw: Int, oldh: Int) {
        super.onSizeChanged(w, h, oldw, oldh)
        updateActiveRect(w, h)
    }

    fun updateActiveRect(w: Int = width, h: Int = height) {
        if (w > 0 && h > 0) {
            activeRect.set(
                safeZonePercent.left * w,
                safeZonePercent.top * h,
                safeZonePercent.right * w,
                safeZonePercent.bottom * h
            )
        }
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)

        // Draw dim background outside activeRect
        canvas.drawRect(0f, 0f, width.toFloat(), activeRect.top, paintDim)
        canvas.drawRect(0f, activeRect.top, activeRect.left, activeRect.bottom, paintDim)
        canvas.drawRect(activeRect.right, activeRect.top, width.toFloat(), activeRect.bottom, paintDim)
        canvas.drawRect(0f, activeRect.bottom, width.toFloat(), height.toFloat(), paintDim)

        // Draw green border
        canvas.drawRect(activeRect, paintBorder)

        // Draw corner handles
        canvas.drawCircle(activeRect.left, activeRect.top, cornerRadius, paintCorner)
        canvas.drawCircle(activeRect.right, activeRect.top, cornerRadius, paintCorner)
        canvas.drawCircle(activeRect.left, activeRect.bottom, cornerRadius, paintCorner)
        canvas.drawCircle(activeRect.right, activeRect.bottom, cornerRadius, paintCorner)
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        val x = event.x
        val y = event.y

        when (event.action) {
            MotionEvent.ACTION_DOWN -> {
                // Determine what we are touching
                val touchRadius = 80f
                draggingMode = when {
                    isNear(x, y, activeRect.left, activeRect.top, touchRadius) -> 1
                    isNear(x, y, activeRect.right, activeRect.top, touchRadius) -> 2
                    isNear(x, y, activeRect.left, activeRect.bottom, touchRadius) -> 3
                    isNear(x, y, activeRect.right, activeRect.bottom, touchRadius) -> 4
                    activeRect.contains(x, y) -> 5
                    else -> 0
                }
                lastTouchX = x
                lastTouchY = y
            }
            MotionEvent.ACTION_MOVE -> {
                val dx = x - lastTouchX
                val dy = y - lastTouchY

                when (draggingMode) {
                    1 -> { // Top-Left
                        activeRect.left = (activeRect.left + dx).coerceIn(0f, activeRect.right - 100f)
                        activeRect.top = (activeRect.top + dy).coerceIn(0f, activeRect.bottom - 100f)
                    }
                    2 -> { // Top-Right
                        activeRect.right = (activeRect.right + dx).coerceIn(activeRect.left + 100f, width.toFloat())
                        activeRect.top = (activeRect.top + dy).coerceIn(0f, activeRect.bottom - 100f)
                    }
                    3 -> { // Bottom-Left
                        activeRect.left = (activeRect.left + dx).coerceIn(0f, activeRect.right - 100f)
                        activeRect.bottom = (activeRect.bottom + dy).coerceIn(activeRect.top + 100f, height.toFloat())
                    }
                    4 -> { // Bottom-Right
                        activeRect.right = (activeRect.right + dx).coerceIn(activeRect.left + 100f, width.toFloat())
                        activeRect.bottom = (activeRect.bottom + dy).coerceIn(activeRect.top + 100f, height.toFloat())
                    }
                    5 -> { // Center Move
                        val newLeft = activeRect.left + dx
                        val newTop = activeRect.top + dy
                        if (newLeft >= 0 && newLeft + activeRect.width() <= width) {
                            activeRect.offset(dx, 0f)
                        }
                        if (newTop >= 0 && newTop + activeRect.height() <= height) {
                            activeRect.offset(0f, dy)
                        }
                    }
                }

                if (draggingMode != 0) {
                    safeZonePercent.set(
                        activeRect.left / width,
                        activeRect.top / height,
                        activeRect.right / width,
                        activeRect.bottom / height
                    )
                    invalidate()
                }

                lastTouchX = x
                lastTouchY = y
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                draggingMode = 0
            }
        }
        return true
    }

    private fun isNear(x: Float, y: Float, targetX: Float, targetY: Float, tolerance: Float): Boolean {
        return Math.hypot((x - targetX).toDouble(), (y - targetY).toDouble()) <= tolerance
    }
}
