package com.fruitvision.agent.mobile_agent

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Point
import android.graphics.PointF
import android.graphics.RectF
import android.graphics.drawable.GradientDrawable
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.media.ImageReader
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.HandlerThread
import android.os.IBinder
import android.os.Looper
import android.util.Log
import android.view.Display
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import kotlin.math.abs
import kotlin.math.hypot
import kotlin.math.max
import kotlin.math.min
import java.nio.ByteBuffer
import java.nio.FloatBuffer
import java.util.Collections
import ai.onnxruntime.OnnxTensor
import ai.onnxruntime.OrtEnvironment
import ai.onnxruntime.OrtSession

class FloatingOverlayService : Service() {

    companion object {
        private const val TAG = "FruitVisionOverlay"
        var projectionResultCode: Int = 0
        var projectionData: Intent? = null

        fun setMediaProjectionData(resultCode: Int, data: Intent) {
            projectionResultCode = resultCode
            projectionData = data
        }

        fun pointToLineSegmentDistance(px: Float, py: Float, x1: Float, y1: Float, x2: Float, y2: Float): Float {
            val dx = x2 - x1
            val dy = y2 - y1
            if (dx == 0f && dy == 0f) {
                return hypot((px - x1).toDouble(), (py - y1).toDouble()).toFloat()
            }
            val t = ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)
            return when {
                t < 0 -> hypot((px - x1).toDouble(), (py - y1).toDouble()).toFloat()
                t > 1 -> hypot((px - x2).toDouble(), (py - y2).toDouble()).toFloat()
                else -> hypot((px - (x1 + t * dx)).toDouble(), (py - (y1 + t * dy)).toDouble()).toFloat()
            }
        }
    }

    private var windowManager: WindowManager? = null
    private var rootContainer: FrameLayout? = null
    private var expandedPill: LinearLayout? = null
    private var minimizedBadge: View? = null
    private var overlayParams: WindowManager.LayoutParams? = null
    private var statusText: TextView? = null
    private var statusDot: View? = null
    private var toggleBtn: Button? = null

    private var isAutonomous = false
    private var isEmergencyStopped = false
    private var isMinimized = false

    // Screen Capture
    private var mediaProjection: MediaProjection? = null
    private var virtualDisplay: VirtualDisplay? = null
    private var imageReader: ImageReader? = null
    private var captureThread: HandlerThread? = null
    private var captureHandler: Handler? = null
    private var ortEnv: OrtEnvironment? = null
    private var ortSession: OrtSession? = null

    private val mainHandler = Handler(Looper.getMainLooper())
    private var lastSwipeTimestamp = 0L
    private val recentSwipes = mutableListOf<Pair<android.graphics.PointF, Long>>()
    private var frameCount = 0L
    private var lastLogTimestamp = 0L
    private val tracker = ObjectTracker()
    private var previousFruits = listOf<android.graphics.PointF>()
    private var previousFruitTimestamp = 0L
    private var modelTargetSize = 320

    private val frameLock = Any()
    private var reusableByteArray: ByteArray? = null
    private var reusableFloatArray: FloatArray? = null

    // Safe Zone Config
    private var touchAreaConfigView: TouchAreaConfigView? = null
    private var configViewParams: WindowManager.LayoutParams? = null
    private var sharedPrefs: android.content.SharedPreferences? = null
    private var showBorder = true
    private var safeZoneRectF = android.graphics.RectF(0.08f, 0.08f, 0.92f, 0.92f)
    private var safeZoneBorderView: SafeZoneBorderView? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        
        sharedPrefs = getSharedPreferences("FruitVisionPrefs", Context.MODE_PRIVATE)
        val left = sharedPrefs?.getFloat("safeLeft", 0.08f) ?: 0.08f
        val top = sharedPrefs?.getFloat("safeTop", 0.08f) ?: 0.08f
        val right = sharedPrefs?.getFloat("safeRight", 0.92f) ?: 0.92f
        val bottom = sharedPrefs?.getFloat("safeBottom", 0.92f) ?: 0.92f
        showBorder = sharedPrefs?.getBoolean("showBorder", true) ?: true
        safeZoneRectF.set(left, top, right, bottom)
        
        val modelFilename = sharedPrefs?.getString("selectedModel", "yolo26_fruit_ninja_v2_320.onnx") ?: "yolo26_fruit_ninja_v2_320.onnx"
        modelTargetSize = if (modelFilename.contains("160")) 160 else if (modelFilename.contains("640")) 640 else 320
        Log.i(TAG, "Loading model: $modelFilename with targetSize=$modelTargetSize")
        
        try {
            ortEnv = OrtEnvironment.getEnvironment()
            val modelBytes = assets.open(modelFilename).readBytes()
            
            // First attempt: With NNAPI
            try {
                val sessionOptions = OrtSession.SessionOptions()
                sessionOptions.addNnapi()
                sessionOptions.setIntraOpNumThreads(4)
                ortSession = ortEnv?.createSession(modelBytes, sessionOptions)
                Log.i(TAG, "ONNX Model loaded successfully WITH NNAPI!")
            } catch (e: Exception) {
                Log.w(TAG, "NNAPI failed to compile model (likely unsupported ops). Falling back to CPU...", e)
                
                // Second attempt: Try XNNPACK or pure CPU fallback
                val cpuSessionOptions = OrtSession.SessionOptions()
                cpuSessionOptions.setIntraOpNumThreads(4)
                try {
                    val xnnpackOptions = mapOf("intra_op_num_threads" to "4")
                    cpuSessionOptions.addXnnpack(xnnpackOptions)
                    Log.i(TAG, "ONNX Model trying XNNPACK Hardware Acceleration...")
                } catch (ex: Exception) {
                    Log.w(TAG, "XNNPACK not available, using raw CPU.", ex)
                }
                ortSession = ortEnv?.createSession(modelBytes, cpuSessionOptions)
                Log.i(TAG, "ONNX Model loaded successfully WITH CPU/XNNPACK FALLBACK!")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Critical error loading ONNX model", e)
        }
        
        startForegroundServiceNotification()
        showFloatingOverlay()
        initScreenCaptureEngine()
        startAccessibilityCheckLoop()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // Read projection data from Intent extras (survives service restart)
        if (intent != null) {
            val code = intent.getIntExtra("projectionResultCode", 0)
            val data = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                intent.getParcelableExtra("projectionData", Intent::class.java)
            } else {
                @Suppress("DEPRECATION")
                intent.getParcelableExtra<Intent>("projectionData")
            }
            if (code != 0 && data != null) {
                projectionResultCode = code
                projectionData = data
                Log.i(TAG, "onStartCommand: received projection data from Intent")
            }
        }

        // If we have projection data but no active capture, init it
        if (mediaProjection == null && projectionData != null && projectionResultCode != 0) {
            Log.i(TAG, "onStartCommand: initializing screen capture")
            initScreenCaptureEngine()
        }
        return START_STICKY
    }

    private fun startForegroundServiceNotification() {
        val channelId = "fruit_vision_overlay"
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                "Fruit Vision Screen Agent",
                NotificationManager.IMPORTANCE_LOW
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager?.createNotificationChannel(channel)
        }

        val notification = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Notification.Builder(this, channelId)
                .setContentTitle("Fruit Vision Agent")
                .setContentText("Screen vision active")
                .setSmallIcon(android.R.drawable.ic_menu_compass)
                .build()
        } else {
            @Suppress("DEPRECATION")
            Notification.Builder(this)
                .setContentTitle("Fruit Vision Agent")
                .setContentText("Screen vision active")
                .setSmallIcon(android.R.drawable.ic_menu_compass)
                .build()
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                101, 
                notification, 
                android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION
            )
        } else {
            startForeground(101, notification)
        }
    }

    /**
     * Get the real physical screen size (accounts for rotation).
     * In landscape Fruit Ninja: width > height (e.g. 2400x1080)
     */
    private fun getRealScreenSize(): Point {
        val wm = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val point = Point()
        @Suppress("DEPRECATION")
        wm.defaultDisplay.getRealSize(point)
        return point
    }

    override fun onConfigurationChanged(newConfig: android.content.res.Configuration) {
        super.onConfigurationChanged(newConfig)
        Log.d(TAG, "Orientation changed! Recreating VirtualDisplay.")
        setupVirtualDisplay()
    }

    private fun initScreenCaptureEngine() {
        if (projectionData == null || projectionResultCode == 0) {
            Log.w(TAG, "MediaProjection data is null! Screen capture won't work.")
            return
        }

        if (captureThread == null) {
            captureThread = HandlerThread("VisionCaptureThread").apply { start() }
            captureHandler = Handler(captureThread!!.looper)
        }

        try {
            if (mediaProjection == null) {
                val projectionManager = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
                mediaProjection = projectionManager.getMediaProjection(projectionResultCode, projectionData!!)
                Log.i(TAG, "MediaProjection obtained successfully!")

                // Android 14+ (API 34): MUST register a callback before createVirtualDisplay
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                    mediaProjection!!.registerCallback(object : MediaProjection.Callback() {
                        override fun onStop() {
                            Log.w(TAG, "MediaProjection stopped by system.")
                            mainHandler.post {
                                isAutonomous = false
                                updateUIState()
                            }
                        }
                    }, mainHandler)
                    Log.i(TAG, "MediaProjection callback registered (Android 14+)")
                }
            }
            setupVirtualDisplay()
        } catch (e: Exception) {
            Log.e(TAG, "MediaProjection initialization failed: $e")
        }
    }

    private val availableScales = floatArrayOf(0.25f, 0.35f, 0.5f, 0.75f, 1.0f)
    private var currentScaleIndex = 1 // Default to 0.35f

    private fun setupVirtualDisplay() {
        if (mediaProjection == null) {
            Log.e(TAG, "setupVirtualDisplay: mediaProjection is null!")
            return
        }

        val realSize = getRealScreenSize()
        val screenWidth = max(realSize.x, realSize.y)   // Force Landscape Width
        val screenHeight = min(realSize.x, realSize.y)  // Force Landscape Height

        // Downscale for performance. Keep aspect ratio.
        val scale = availableScales[currentScaleIndex]
        val captureWidth = (screenWidth * scale).toInt()
        val captureHeight = (screenHeight * scale).toInt()

        Log.i(TAG, "Screen: ${screenWidth}x${screenHeight}, Capture: ${captureWidth}x${captureHeight} (Scale: $scale)")

        val metrics = resources.displayMetrics

        // Create a new ImageReader for the new resolution
        val oldReader = imageReader
        imageReader = ImageReader.newInstance(captureWidth, captureHeight, PixelFormat.RGBA_8888, 3)
        
        if (virtualDisplay == null) {
            // First time creation
            virtualDisplay = mediaProjection?.createVirtualDisplay(
                "FruitVisionDisplay",
                captureWidth,
                captureHeight,
                metrics.densityDpi,
                DisplayManager.VIRTUAL_DISPLAY_FLAG_AUTO_MIRROR,
                imageReader!!.surface,
                null,
                captureHandler
            )
        } else {
            // Resize existing display to avoid Android 14 SecurityException (cannot call createVirtualDisplay twice)
            virtualDisplay?.resize(captureWidth, captureHeight, metrics.densityDpi)
            virtualDisplay?.surface = imageReader!!.surface
        }

        // Close the old reader AFTER assigning the new surface
        synchronized(frameLock) {
            try {
                oldReader?.close()
            } catch (e: Exception) {
                Log.w(TAG, "Error closing old ImageReader: $e")
            }
        }

        imageReader?.setOnImageAvailableListener({ reader ->
            val captureStart = System.currentTimeMillis()
            val image = reader.acquireLatestImage() ?: return@setOnImageAvailableListener
            val captureTime = System.currentTimeMillis() - captureStart
            
            synchronized(frameLock) {
                try {
                    frameCount++
                    if (isAutonomous && !isEmergencyStopped) {
                        analyzeFrameAndSlice(image, screenWidth, screenHeight, captureTime)
                    }
                } catch (e: Exception) {
                    Log.e(TAG, "Frame analysis error: ${e.message}")
                } finally {
                    image.close()
                }
            }
        }, captureHandler)

        Log.i(TAG, "VirtualDisplay created OK: ${captureWidth}x${captureHeight}")
    }

    /**
     * Core vision: read pixels from captured frame, find bright fruit colors,
     * find dark bomb blobs, cluster them, and swipe through safe fruits.
     */
    private fun analyzeFrameAndSlice(image: android.media.Image, screenWidth: Int, screenHeight: Int, captureTime: Long) {
        if (ortSession == null) return

        val plane = image.planes[0]
        val buffer = plane.buffer
        val pixelStride = plane.pixelStride
        val rowStride = plane.rowStride
        val imgWidth = image.width
        val imgHeight = image.height
        val now = System.currentTimeMillis()

        try {
            val targetSize = modelTargetSize
            
            val t0 = System.currentTimeMillis()
            val floatArray = imageToONNXTensor(buffer, imgWidth, imgHeight, pixelStride, rowStride, targetSize)
            val t1 = System.currentTimeMillis()
            
            val tensor = OnnxTensor.createTensor(
                ortEnv, 
                FloatBuffer.wrap(floatArray), 
                longArrayOf(1, 3, targetSize.toLong(), targetSize.toLong())
            )
            
            val t2 = System.currentTimeMillis()
            val result = ortSession?.run(Collections.singletonMap("images", tensor))
            try {
                val output = result?.get(0)?.value as? Array<Array<FloatArray>>
                val t3 = System.currentTimeMillis()
                
                if (output != null) {
                    val rawOut = output[0] // shape: [300][6] for YOLOv10
                val detections = mutableListOf<Detection>()
                
                val confThreshold = 0.45f
                
                for (i in rawOut.indices) {
                    val det = rawOut[i]
                    val conf = det[4]
                    
                    if (conf < confThreshold) continue
                    
                    val left = det[0]
                    val top = det[1]
                    val right = det[2]
                    val bottom = det[3]
                    val cls = det[5].toInt()
                    
                    val w = right - left
                    val h = bottom - top
                    val cx = left + (w / 2f)
                    val cy = top + (h / 2f)
                    
                    detections.add(Detection(cx, cy, w, h, conf, cls))
                }
                
                // Track directly without NMS
                val trackedObjects = tracker.update(detections)
                
                val fruits = mutableListOf<ObjectTracker.TrackedObject>()
                val bombs = mutableListOf<ObjectTracker.TrackedObject>()
                
                val scale = min(targetSize.toFloat() / imgWidth, targetSize.toFloat() / imgHeight)
                val padW = (targetSize - (imgWidth * scale)) / 2f
                val padH = (targetSize - (imgHeight * scale)) / 2f
                
                for (t in trackedObjects) {
                    if (t.framesMissing > 0) continue // Only strike visible objects
                    
                    val origX = (t.rawX - padW) / scale
                    val origY = (t.rawY - padH) / scale
                    
                    val sx = (origX / imgWidth.toFloat()) * screenWidth.toFloat()
                    val sy = (origY / imgHeight.toFloat()) * screenHeight.toFloat()
                    
                    val leftBound = safeZoneRectF.left * screenWidth.toFloat()
                    val rightBound = safeZoneRectF.right * screenWidth.toFloat()
                    val topBound = safeZoneRectF.top * screenHeight.toFloat()
                    val bottomBound = safeZoneRectF.bottom * screenHeight.toFloat()
                    
                    if (sx >= leftBound && sx <= rightBound &&
                        sy >= topBound && sy <= bottomBound) {
                        if (t.cls == 0) {
                            fruits.add(t)
                        } else {
                            bombs.add(t)
                        }
                    }
                }

                val t4 = System.currentTimeMillis()

                if (frameCount % 30 == 0L) {
                    val currentScale = availableScales[currentScaleIndex]
                    Log.d(TAG, "Performance (Scale $currentScale) | Capture: ${captureTime}ms | Preprocess: ${t1-t0}ms | TensorBuild: ${t2-t1}ms | Inference: ${t3-t2}ms | NMS+Track: ${t4-t3}ms | Total Pipeline: ${t4-t0+captureTime}ms")
                    Log.d(TAG, "Frame #$frameCount | YOLO: fruits=${fruits.size}, bombs=${bombs.size}")
                }
                
                if (fruits.isNotEmpty()) {
                    val bombPositions = bombs.map { b ->
                        val bOrigX = (b.rawX - padW) / scale
                        val bOrigY = (b.rawY - padH) / scale
                        val bx = (bOrigX / imgWidth.toFloat()) * screenWidth.toFloat()
                        val by = (bOrigY / imgHeight.toFloat()) * screenHeight.toFloat()
                        PointF(bx, by)
                    }
                    
                    val bombSafeRadius = 180.0 // About 10-15% of screen height to be absolutely safe (around 10px on original scale)
                    
                    val safeFruits = fruits.filter { f ->
                        val origX = (f.rawX - padW) / scale
                        val origY = (f.rawY - padH) / scale
                        val sx = (origX / imgWidth.toFloat()) * screenWidth.toFloat()
                        val sy = (origY / imgHeight.toFloat()) * screenHeight.toFloat()
                        bombPositions.none { b -> 
                            hypot((sx - b.x).toDouble(), (sy - b.y).toDouble()) < bombSafeRadius 
                        }
                    }
                    
                    if (safeFruits.isNotEmpty()) {
                        val targets = safeFruits.filter { !it.alreadySliced }

                        if (targets.isNotEmpty()) {
                            val targetPoints = targets.map { t ->
                                val origX = (t.rawX - padW) / scale
                                val origY = (t.rawY - padH) / scale
                                val sx = (origX / imgWidth.toFloat()) * screenWidth.toFloat()
                                val sy = (origY / imgHeight.toFloat()) * screenHeight.toFloat()
                                Pair(t, PointF(sx, sy))
                            }
                        
                        // Unified safe path routing
                        val orderedPaths = mutableListOf<MutableList<Pair<ObjectTracker.TrackedObject, PointF>>>()
                        val remaining = targetPoints.toMutableList()
                        
                        while (remaining.isNotEmpty()) {
                            var current = remaining.minByOrNull { it.second.x }!!
                            val currentPath = mutableListOf(current)
                            remaining.remove(current)
                            
                            while (remaining.isNotEmpty()) {
                                val nearest = remaining.minByOrNull { 
                                    hypot((it.second.x - current.second.x).toDouble(), (it.second.y - current.second.y).toDouble()) 
                                }!!
                                
                                // Check if line segment crosses any bomb's exclusion ray
                                val crossesBomb = bombPositions.any { b -> 
                                    pointToLineSegmentDistance(b.x, b.y, current.second.x, current.second.y, nearest.second.x, nearest.second.y) < bombSafeRadius 
                                }
                                
                                if (crossesBomb) {
                                    break // Stop this path, don't connect across the bomb
                                }
                                
                                currentPath.add(nearest)
                                remaining.remove(nearest)
                                current = nearest
                            }
                            orderedPaths.add(currentPath)
                        }
                        
                        val clustersForDispatch = orderedPaths.map { path -> 
                            if (path.size == 1) {
                                // Make a small slash for single isolated targets
                                listOf(
                                    Pair(path[0].second.x, path[0].second.y),
                                    Pair(path[0].second.x + 30f, path[0].second.y + 30f)
                                )
                            } else {
                                path.map { Pair(it.second.x, it.second.y) }
                            }
                        }
                        
                        FruitSwipeAccessibilityService.stopChasingSwipe() // Clear old state
                        FruitSwipeAccessibilityService.dispatchSimultaneousPaths(clustersForDispatch)
                        
                        targets.forEach { tracker.markSliced(it.id) }
                        
                        mainHandler.post {
                            statusText?.text = "يقطع: ${safeFruits.size} 🍉 (ضرب آمن)"
                        }
                    } else {
                        FruitSwipeAccessibilityService.stopChasingSwipe()
                        mainHandler.post {
                            statusText?.text = "لا توجد أهداف جديدة"
                        }
                    }
                } else {
                    FruitSwipeAccessibilityService.stopChasingSwipe()
                    mainHandler.post {
                        statusText?.text = "يتجنب القنابل 💣"
                    }
                }
            } else {
                FruitSwipeAccessibilityService.stopChasingSwipe()
                mainHandler.post {
                    statusText?.text = "يبحث... 🔍"
                }
            }
            }
            } finally {
                tensor.close()
                result?.close()
            }
        } catch (e: Exception) {
            Log.e(TAG, "ONNX Inference failed", e)
        }
    }

    /**
     * Periodically check if Accessibility service is still running.
     */
    private fun startAccessibilityCheckLoop() {
        val loopHandler = Handler(Looper.getMainLooper())
        loopHandler.post(object : Runnable {
            override fun run() {
                if (isAutonomous && !isEmergencyStopped) {
                    if (!FruitSwipeAccessibilityService.isServiceRunning()) {
                        Toast.makeText(
                            this@FloatingOverlayService,
                            "Accessibility service not running!",
                            Toast.LENGTH_SHORT
                        ).show()
                        isAutonomous = false
                        updateUIState()
                    }
                }
                loopHandler.postDelayed(this, 2000L)
            }
        })
    }

    private fun clusterPoints(points: List<PointF>, radius: Float): List<PointF> {
        if (points.isEmpty()) return emptyList()
        val clusters = mutableListOf<MutableList<PointF>>()

        for (p in points) {
            var merged = false
            for (cluster in clusters) {
                // Check distance to cluster centroid
                val cx = cluster.map { it.x }.average().toFloat()
                val cy = cluster.map { it.y }.average().toFloat()
                if (hypot((cx - p.x).toDouble(), (cy - p.y).toDouble()) < radius) {
                    cluster.add(p)
                    merged = true
                    break
                }
            }
            if (!merged) {
                clusters.add(mutableListOf(p))
            }
        }

        // Return centroids of clusters with at least 3 pixels (filter noise)
        return clusters.filter { it.size >= 3 }.map { cluster ->
            PointF(
                cluster.map { it.x }.average().toFloat(),
                cluster.map { it.y }.average().toFloat()
            )
        }
    }

    private fun showFloatingOverlay() {
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager

        val layoutType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = 30
            y = 160
        }
        overlayParams = params

        val root = FrameLayout(this)

        // 1. Minimized Badge
        val miniBubble = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(18, 18, 18, 18)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#D90F0A2A"))
                shape = GradientDrawable.OVAL
                setStroke(3, Color.parseColor("#A855F7"))
            }
            visibility = View.GONE

            val miniText = TextView(this@FloatingOverlayService).apply {
                text = "\uD83C\uDF49"
                textSize = 18f
            }
            addView(miniText)

            setOnClickListener {
                toggleMinimize(false)
            }
        }
        minimizedBadge = miniBubble
        root.addView(miniBubble)

        // 2. Expanded Control Pill
        val pill = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(16, 10, 16, 10)
            gravity = Gravity.CENTER_VERTICAL
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#F20F0A2A"))
                cornerRadius = 48f
                setStroke(3, Color.parseColor("#A855F7"))
            }
        }
        expandedPill = pill
        root.addView(pill)

        // Status Indicator Dot
        val dot = View(this).apply {
            val dotSize = 20
            layoutParams = LinearLayout.LayoutParams(dotSize, dotSize).apply {
                setMargins(0, 0, 10, 0)
            }
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(Color.parseColor("#9CA3AF"))
            }
        }
        statusDot = dot
        pill.addView(dot)

        // Status Label
        val label = TextView(this).apply {
            text = "Ready"
            setTextColor(Color.WHITE)
            textSize = 11f
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            setPadding(0, 0, 10, 0)
        }
        statusText = label
        pill.addView(label)

        // Start/Stop Toggle Button
        val btn = Button(this).apply {
            text = "\u25B6 Start"
            setTextColor(Color.WHITE)
            textSize = 11f
            typeface = android.graphics.Typeface.DEFAULT_BOLD
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#10B981"))
                cornerRadius = 20f
            }
            setPadding(12, 6, 12, 6)
            setOnClickListener {
                if (!FruitSwipeAccessibilityService.isServiceRunning()) {
                    Toast.makeText(this@FloatingOverlayService, "Enable Accessibility first!", Toast.LENGTH_SHORT).show()
                    return@setOnClickListener
                }
                isEmergencyStopped = false
                isAutonomous = !isAutonomous
                updateUIState()
                if (isAutonomous) {
                    Toast.makeText(this@FloatingOverlayService, "Slicing started!", Toast.LENGTH_SHORT).show()
                }
            }
        }
        toggleBtn = btn
        pill.addView(btn)

        // Instant Slash Test Button
        val slashNowBtn = Button(this).apply {
            text = "\u26A1 Slash"
            setTextColor(Color.WHITE)
            textSize = 10f
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                setMargins(6, 0, 6, 0)
            }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#7C3AED"))
                cornerRadius = 20f
            }
            setPadding(10, 6, 10, 6)
            setOnClickListener {
                if (!FruitSwipeAccessibilityService.isServiceRunning()) {
                    Toast.makeText(this@FloatingOverlayService, "Enable Accessibility first!", Toast.LENGTH_SHORT).show()
                } else {
                    val size = getRealScreenSize()
                    val w = max(size.x, size.y).toFloat()
                    val h = min(size.x, size.y).toFloat()
                    // Two crossing diagonal slashes
                    FruitSwipeAccessibilityService.dispatchSwipe(w * 0.15f, h * 0.70f, w * 0.85f, h * 0.30f, 80L)
                    Handler(Looper.getMainLooper()).postDelayed({
                        FruitSwipeAccessibilityService.dispatchSwipe(w * 0.85f, h * 0.70f, w * 0.15f, h * 0.30f, 80L)
                    }, 100)
                    Toast.makeText(this@FloatingOverlayService, "Slash executed!", Toast.LENGTH_SHORT).show()
                }
            }
        }
        pill.addView(slashNowBtn)

        // Scale Toggle Button
        val scaleBtn = Button(this).apply {
            val s = availableScales[currentScaleIndex]
            text = "🔍 ${s}x"
            setTextColor(Color.WHITE)
            textSize = 10f
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                setMargins(0, 0, 6, 0)
            }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#F59E0B"))
                cornerRadius = 20f
            }
            setPadding(8, 6, 8, 6)
            setOnClickListener {
                currentScaleIndex = (currentScaleIndex + 1) % availableScales.size
                val newScale = availableScales[currentScaleIndex]
                text = "🔍 ${newScale}x"
                Toast.makeText(this@FloatingOverlayService, "Scale set to $newScale", Toast.LENGTH_SHORT).show()
                setupVirtualDisplay()
            }
        }
        pill.addView(scaleBtn)

        // Edit Touch Area Button
        val areaBtn = Button(this).apply {
            text = "📐 Area"
            setTextColor(Color.WHITE)
            textSize = 10f
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                setMargins(0, 0, 6, 0)
            }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#3B82F6"))
                cornerRadius = 20f
            }
            setPadding(8, 6, 8, 6)
            setOnClickListener {
                showTouchAreaConfigurator()
            }
        }
        pill.addView(areaBtn)

        // Toggle Border Button
        val borderBtn = Button(this).apply {
            text = "🟩 Border"
            setTextColor(Color.WHITE)
            textSize = 10f
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                setMargins(0, 0, 6, 0)
            }
            background = GradientDrawable().apply {
                setColor(if (showBorder) Color.parseColor("#10B981") else Color.parseColor("#4B5563"))
                cornerRadius = 20f
            }
            setPadding(8, 6, 8, 6)
            setOnClickListener {
                showBorder = !showBorder
                safeZoneBorderView?.visibility = if (showBorder) View.VISIBLE else View.GONE
                sharedPrefs?.edit()?.putBoolean("showBorder", showBorder)?.apply()
                (background as GradientDrawable).setColor(if (showBorder) Color.parseColor("#10B981") else Color.parseColor("#4B5563"))
            }
        }
        pill.addView(borderBtn)

        // E-STOP Button
        val estopBtn = Button(this).apply {
            text = "\uD83D\uDED1"
            setTextColor(Color.WHITE)
            textSize = 11f
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                setMargins(0, 0, 6, 0)
            }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#DC2626"))
                cornerRadius = 20f
            }
            setPadding(8, 6, 8, 6)
            setOnClickListener {
                isEmergencyStopped = true
                isAutonomous = false
                updateUIState()
                Toast.makeText(this@FloatingOverlayService, "Emergency stop!", Toast.LENGTH_SHORT).show()
            }
        }
        pill.addView(estopBtn)

        // Minimize Button
        val hideBtn = Button(this).apply {
            text = "\uD83D\uDC41"
            setTextColor(Color.WHITE)
            textSize = 11f
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                setMargins(0, 0, 6, 0)
            }
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#4B5563"))
                cornerRadius = 20f
            }
            setPadding(8, 6, 8, 6)
            setOnClickListener {
                toggleMinimize(true)
            }
        }
        pill.addView(hideBtn)

        // Close Button
        val closeBtn = Button(this).apply {
            text = "\u2715"
            setTextColor(Color.WHITE)
            textSize = 10f
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#374151"))
                cornerRadius = 20f
            }
            setPadding(8, 6, 8, 6)
            setOnClickListener {
                stopSelf()
            }
        }
        pill.addView(closeBtn)

        // Drag Listener
        root.setOnTouchListener(object : View.OnTouchListener {
            private var initialX = 0
            private var initialY = 0
            private var initialTouchX = 0f
            private var initialTouchY = 0f
            private var isDragging = false

            override fun onTouch(v: View?, event: MotionEvent): Boolean {
                when (event.action) {
                    MotionEvent.ACTION_DOWN -> {
                        initialX = params.x
                        initialY = params.y
                        initialTouchX = event.rawX
                        initialTouchY = event.rawY
                        isDragging = false
                        return false
                    }
                    MotionEvent.ACTION_MOVE -> {
                        val dx = (event.rawX - initialTouchX).toInt()
                        val dy = (event.rawY - initialTouchY).toInt()
                        if (abs(dx) > 10 || abs(dy) > 10) {
                            isDragging = true
                            params.x = initialX + dx
                            params.y = initialY + dy
                            windowManager?.updateViewLayout(root, params)
                            return true
                        }
                    }
                    MotionEvent.ACTION_UP -> {
                        if (!isDragging && isMinimized) {
                            toggleMinimize(false)
                            return true
                        }
                    }
                }
                return false
            }
        })

        val borderParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        )
        safeZoneBorderView = SafeZoneBorderView(this, safeZoneRectF)
        safeZoneBorderView?.visibility = if (showBorder) View.VISIBLE else View.GONE
        windowManager?.addView(safeZoneBorderView, borderParams)

        rootContainer = root
        windowManager?.addView(rootContainer, params)
    }

    private fun updateUIState() {
        if (isAutonomous) {
            statusText?.text = "Slicing"
            statusText?.setTextColor(Color.parseColor("#10B981"))
            toggleBtn?.text = "⏹ Stop"
            toggleBtn?.background = GradientDrawable().apply {
                setColor(Color.parseColor("#6B7280"))
                cornerRadius = 20f
            }
            (statusDot?.background as GradientDrawable).setColor(Color.parseColor("#10B981"))
        } else {
            statusText?.text = if (isEmergencyStopped) "Stopped" else "Ready"
            statusText?.setTextColor(if (isEmergencyStopped) Color.parseColor("#DC2626") else Color.WHITE)
            toggleBtn?.text = "▶ Start"
            toggleBtn?.background = GradientDrawable().apply {
                setColor(Color.parseColor("#10B981"))
                cornerRadius = 20f
            }
            (statusDot?.background as GradientDrawable).setColor(
                if (isEmergencyStopped) Color.parseColor("#DC2626") else Color.parseColor("#9CA3AF")
            )
        }
    }

    private fun showTouchAreaConfigurator() {
        if (touchAreaConfigView != null) return

        // Create the full-screen transparent view for configuring the area
        touchAreaConfigView = TouchAreaConfigView(this).apply {
            safeZonePercent = RectF(safeZoneRectF)
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        }

        // Wrapper to add buttons on top of it
        val wrapper = FrameLayout(this)
        wrapper.addView(touchAreaConfigView)
        
        // Hide static border to prevent double border
        if (showBorder) {
            safeZoneBorderView?.visibility = View.GONE
        }

        // Save & Close Button
        val saveBtn = Button(this).apply {
            text = "✅ Save & Close"
            setTextColor(Color.WHITE)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#10B981"))
                cornerRadius = 20f
            }
            layoutParams = FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.WRAP_CONTENT,
                FrameLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
                setMargins(0, 0, 0, 100)
            }
            setOnClickListener {
                hideTouchAreaConfigurator(save = true)
            }
        }
        wrapper.addView(saveBtn)

        val layoutType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        configViewParams = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            // Need touches to be passed to this view
            flags = flags and WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE.inv()
        }

        windowManager?.addView(wrapper, configViewParams)
        // Store the wrapper in touchAreaConfigView variable reference for easier removal
        touchAreaConfigView?.tag = wrapper
    }

    private fun hideTouchAreaConfigurator(save: Boolean) {
        val wrapper = touchAreaConfigView?.tag as? FrameLayout
        if (wrapper != null) {
            windowManager?.removeView(wrapper)
        }
        if (save && touchAreaConfigView != null) {
            safeZoneRectF.set(touchAreaConfigView!!.safeZonePercent)
            sharedPrefs?.edit()?.apply {
                putFloat("safeLeft", safeZoneRectF.left)
                putFloat("safeTop", safeZoneRectF.top)
                putFloat("safeRight", safeZoneRectF.right)
                putFloat("safeBottom", safeZoneRectF.bottom)
                apply()
            }
            safeZoneBorderView?.safeZonePercent = safeZoneRectF
            safeZoneBorderView?.invalidate()
            Toast.makeText(this, "Touch area saved!", Toast.LENGTH_SHORT).show()
        }
        if (showBorder) {
            safeZoneBorderView?.visibility = View.VISIBLE
        }
        touchAreaConfigView = null
    }

    private fun toggleMinimize(minimize: Boolean) {
        isMinimized = minimize
        if (minimize) {
            expandedPill?.visibility = View.GONE
            minimizedBadge?.visibility = View.VISIBLE
        } else {
            expandedPill?.visibility = View.VISIBLE
            minimizedBadge?.visibility = View.GONE
        }
        overlayParams?.let { windowManager?.updateViewLayout(rootContainer, it) }
    }

    override fun onDestroy() {
        super.onDestroy()
        isAutonomous = false
        try {
            virtualDisplay?.release()
            imageReader?.close()
            mediaProjection?.stop()
            captureThread?.quitSafely()
        } catch (e: Exception) {
            Log.e(TAG, "Cleanup error: $e")
        }
        if (rootContainer != null) {
            windowManager?.removeView(rootContainer)
            rootContainer = null
        }
    }

    // --- ONNX Helper Classes and Functions ---

    data class Detection(val x: Float, val y: Float, val w: Float, val h: Float, val conf: Float, val cls: Int)

    private fun imageToONNXTensor(
        buffer: ByteBuffer,
        imgW: Int,
        imgH: Int,
        pixelStride: Int,
        rowStride: Int,
        targetSize: Int
    ): FloatArray {
        val capacity = buffer.remaining()
        if (reusableByteArray == null || reusableByteArray!!.size < capacity) {
            reusableByteArray = ByteArray(capacity)
        }
        val byteArray = reusableByteArray!!
        buffer.get(byteArray, 0, capacity)
        
        val floatSize = 3 * targetSize * targetSize
        if (reusableFloatArray == null || reusableFloatArray!!.size < floatSize) {
            reusableFloatArray = FloatArray(floatSize)
        }
        val floatArray = reusableFloatArray!!
        val channelOffset = targetSize * targetSize
        
        val scale = min(targetSize.toFloat() / imgW, targetSize.toFloat() / imgH)
        val newW = (imgW * scale).toInt()
        val newH = (imgH * scale).toInt()
        
        val padW = (targetSize - newW) / 2
        val padH = (targetSize - newH) / 2
        
        for (y in 0 until targetSize) {
            for (x in 0 until targetSize) {
                val outIdx = y * targetSize + x
                
                if (x >= padW && x < padW + newW && y >= padH && y < padH + newH) {
                    val srcX = (x - padW) / scale
                    val srcY = (y - padH) / scale
                    
                    val x1 = srcX.toInt().coerceIn(0, imgW - 2)
                    val y1 = srcY.toInt().coerceIn(0, imgH - 2)
                    val x2 = x1 + 1
                    val y2 = y1 + 1
                    
                    val dx = srcX - x1
                    val dy = srcY - y1
                    
                    fun getChannel(px: Int, py: Int, c: Int): Float {
                        val offset = py * rowStride + px * pixelStride + c
                        return if (offset < capacity) (byteArray[offset].toInt() and 0xFF) / 255f else 0f
                    }
                    
                    for (c in 0..2) {
                        val v11 = getChannel(x1, y1, c)
                        val v12 = getChannel(x1, y2, c)
                        val v21 = getChannel(x2, y1, c)
                        val v22 = getChannel(x2, y2, c)
                        
                        val interp = v11 * (1 - dx) * (1 - dy) +
                                     v21 * dx * (1 - dy) +
                                     v12 * (1 - dx) * dy +
                                     v22 * dx * dy
                                     
                        floatArray[outIdx + c * channelOffset] = interp
                    }
                } else {
                    floatArray[outIdx] = 0.5f
                    floatArray[outIdx + channelOffset] = 0.5f
                    floatArray[outIdx + 2 * channelOffset] = 0.5f
                }
            }
        }
        return floatArray
    }
}
