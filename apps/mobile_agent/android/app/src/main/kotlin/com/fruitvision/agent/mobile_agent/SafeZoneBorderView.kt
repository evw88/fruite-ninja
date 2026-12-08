package com.fruitvision.agent.mobile_agent

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.view.View

class SafeZoneBorderView(context: Context, var safeZonePercent: RectF) : View(context) {

    private val paintBorder = Paint().apply {
        color = Color.parseColor("#8010B981") // 50% opacity Green
        style = Paint.Style.STROKE
        strokeWidth = 6f
        pathEffect = android.graphics.DashPathEffect(floatArrayOf(20f, 10f), 0f)
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        val w = width.toFloat()
        val h = height.toFloat()
        
        if (w > 0 && h > 0) {
            val rect = RectF(
                safeZonePercent.left * w,
                safeZonePercent.top * h,
                safeZonePercent.right * w,
                safeZonePercent.bottom * h
            )
            canvas.drawRect(rect, paintBorder)
        }
    }
}
