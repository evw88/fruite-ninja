import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const FruitVisionMobileApp());
}

class FruitVisionMobileApp extends StatelessWidget {
  const FruitVisionMobileApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Fruit Vision Screen Agent',
      debugShowCheckedModeBanner: false,
      theme: ThemeData.dark().copyWith(
        scaffoldBackgroundColor: const Color(0xFF0A0714),
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFFA855F7),
          secondary: Color(0xFF10B981),
          surface: Color(0xFF130F26),
        ),
      ),
      home: const AgentHomeScreen(),
    );
  }
}

class AgentHomeScreen extends StatefulWidget {
  const AgentHomeScreen({super.key});

  @override
  State<AgentHomeScreen> createState() => _AgentHomeScreenState();
}

class _AgentHomeScreenState extends State<AgentHomeScreen> with WidgetsBindingObserver {
  static const _channel = MethodChannel('com.fruitvision.agent/overlay');

  final Map<String, String> _availableModels = {
    'yolo26_fruit_ninja_v2_320.onnx': 'YOLOv26 Fast (320px) [Recommended]',
    'yolo26_fruit_ninja_v2.onnx': 'YOLOv26 Quality (640px)',
    'yolo26n_160.onnx': 'YOLOv26 Nano Ultra-Fast (160px)',
    'yolo26s_320.onnx': 'YOLOv26 Small (320px)',
    'yolo26_fruit_ninja.onnx': 'YOLOv26 Original (640px)',
    'fruit_vision_yolo.onnx': 'Fruit Vision YOLO (Custom)',
  };
  String _selectedModel = 'yolo26_fruit_ninja_v2_320.onnx';

  bool _hasOverlayPerm = false;
  bool _hasAccessibility = false;
  bool _isOverlayRunning = false;
  Timer? _permPollTimer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _refreshPermissions();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _permPollTimer?.cancel();
    super.dispose();
  }

  /// Called every time app comes back to foreground (after granting permission in Settings)
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      debugPrint("App resumed — refreshing permissions");
      _refreshPermissions();
    }
  }

  Future<void> _refreshPermissions() async {
    try {
      final overlay = await _channel.invokeMethod<bool>('checkPermission') ?? false;
      final acc = await _channel.invokeMethod<bool>('checkAccessibility') ?? false;
      if (mounted) {
        setState(() {
          _hasOverlayPerm = overlay;
          _hasAccessibility = acc;
        });
      }
    } catch (e) {
      debugPrint("Permission check error: $e");
    }
  }

  Future<void> _requestOverlayPermission() async {
    await _channel.invokeMethod('requestPermission');
    // Start polling until permission is granted (user is in Settings)
    _startPermissionPolling();
  }

  Future<void> _requestAccessibility() async {
    await _channel.invokeMethod('requestAccessibility');
    _startPermissionPolling();
  }

  void _startPermissionPolling() {
    _permPollTimer?.cancel();
    _permPollTimer = Timer.periodic(const Duration(seconds: 1), (_) async {
      await _refreshPermissions();
      if (_hasOverlayPerm && _hasAccessibility) {
        _permPollTimer?.cancel();
      }
    });
  }

  Future<void> _launchScreenAgent() async {
    if (!_hasOverlayPerm) {
      _showPermDialog(
        icon: Icons.layers,
        iconColor: const Color(0xFFA855F7),
        title: "Overlay Permission",
        body: "The app needs 'Display over other apps' permission to show the floating control pill over Fruit Ninja.\n\nTap 'Open Settings' and enable it.",
        buttonText: "Open Settings",
        onAction: _requestOverlayPermission,
      );
      return;
    }

    if (!_hasAccessibility) {
      _showPermDialog(
        icon: Icons.touch_app,
        iconColor: const Color(0xFF10B981),
        title: "Accessibility Service",
        body: "To auto-swipe and cut fruits, enable the Accessibility Service:\n\n1. Tap 'Open Settings'\n2. Find 'Fruit Vision Agent'\n3. Toggle it ON and tap Allow",
        buttonText: "Open Settings",
        onAction: _requestAccessibility,
      );
      return;
    }

    // Both permissions OK — request screen capture and start overlay
    try {
      await _channel.invokeMethod('setModel', {'model': _selectedModel});
      final granted = await _channel.invokeMethod<bool>('requestScreenCapture') ?? false;
      if (granted && mounted) {
        setState(() => _isOverlayRunning = true);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            backgroundColor: Color(0xFF10B981),
            content: Text("✅ Screen Agent launched! Open Fruit Ninja and tap ▶ Start"),
            duration: Duration(seconds: 4),
          ),
        );
      }
    } catch (e) {
      debugPrint("Launch error: $e");
    }
  }

  Future<void> _stopAgent() async {
    await _channel.invokeMethod('stopOverlay');
    if (mounted) setState(() => _isOverlayRunning = false);
  }

  Future<void> _testSwipe() async {
    final ok = await _channel.invokeMethod<bool>('testSwipe') ?? false;
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      backgroundColor: ok ? const Color(0xFF10B981) : const Color(0xFFEF4444),
      content: Text(ok ? "⚡ Swipe executed!" : "⚠️ Enable Accessibility first"),
    ));
  }

  void _showPermDialog({
    required IconData icon,
    required Color iconColor,
    required String title,
    required String body,
    required String buttonText,
    required VoidCallback onAction,
  }) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        backgroundColor: const Color(0xFF16112E),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: Row(children: [
          Icon(icon, color: iconColor),
          const SizedBox(width: 10),
          Expanded(child: Text(title, style: const TextStyle(fontSize: 16))),
        ]),
        content: Text(body, style: const TextStyle(fontSize: 13, color: Colors.white70)),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text("Cancel", style: TextStyle(color: Colors.white54)),
          ),
          ElevatedButton(
            onPressed: () { Navigator.pop(ctx); onAction(); },
            style: ElevatedButton.styleFrom(backgroundColor: iconColor),
            child: Text(buttonText),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFF130D2E), Color(0xFF0A0714)],
          ),
        ),
        child: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Header
                const Text("Fruit Vision", style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold)),
                const Text("Screen Agent", style: TextStyle(fontSize: 16, color: Colors.white60)),
                const SizedBox(height: 24),

                // Permission Status Cards
                _permCard("Overlay Permission", "Display over other apps",
                    _hasOverlayPerm, Icons.layers, _requestOverlayPermission),
                const SizedBox(height: 10),
                _permCard("Accessibility Service", "Auto-swipe to cut fruits",
                    _hasAccessibility, Icons.touch_app, _requestAccessibility),
                const SizedBox(height: 24),

                // Model Selection
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                  decoration: BoxDecoration(
                    color: const Color(0xFF130F26),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFF261D47)),
                  ),
                  child: DropdownButtonHideUnderline(
                    child: DropdownButton<String>(
                      value: _selectedModel,
                      isExpanded: true,
                      dropdownColor: const Color(0xFF16112E),
                      icon: const Icon(Icons.arrow_drop_down, color: Color(0xFFA855F7)),
                      style: const TextStyle(color: Colors.white, fontSize: 14),
                      onChanged: (String? newValue) {
                        if (newValue != null) {
                          setState(() {
                            _selectedModel = newValue;
                          });
                        }
                      },
                      items: _availableModels.entries.map((entry) {
                        return DropdownMenuItem<String>(
                          value: entry.key,
                          child: Text(entry.value),
                        );
                      }).toList(),
                    ),
                  ),
                ),
                const SizedBox(height: 24),

                // Main Launch Button
                SizedBox(
                  width: double.infinity,
                  height: 56,
                  child: ElevatedButton.icon(
                    onPressed: _isOverlayRunning ? _stopAgent : _launchScreenAgent,
                    icon: Icon(_isOverlayRunning ? Icons.stop : Icons.play_arrow, size: 28),
                    label: Text(
                      _isOverlayRunning ? "Stop Agent" : "Launch Screen Agent",
                      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _isOverlayRunning
                          ? const Color(0xFFDC2626)
                          : (_hasOverlayPerm && _hasAccessibility)
                              ? const Color(0xFF10B981)
                              : const Color(0xFF4B5563),
                      foregroundColor: Colors.white,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                ),
                const SizedBox(height: 12),

                // Test Swipe Button
                SizedBox(
                  width: double.infinity,
                  height: 48,
                  child: OutlinedButton.icon(
                    onPressed: _testSwipe,
                    icon: const Icon(Icons.flash_on, color: Color(0xFFFBBF24)),
                    label: const Text("Test Swipe", style: TextStyle(color: Colors.white)),
                    style: OutlinedButton.styleFrom(
                      side: const BorderSide(color: Color(0xFFFBBF24)),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    ),
                  ),
                ),
                const SizedBox(height: 24),

                // Instructions
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: const Color(0xFF130F26),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: const Color(0xFF261D47)),
                  ),
                  child: const Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text("How to use:", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                      SizedBox(height: 10),
                      Text("1. Grant both permissions above (they auto-refresh)", style: TextStyle(color: Colors.white70, fontSize: 13)),
                      SizedBox(height: 4),
                      Text("2. Tap 'Launch Screen Agent'", style: TextStyle(color: Colors.white70, fontSize: 13)),
                      SizedBox(height: 4),
                      Text("3. Allow screen recording when prompted", style: TextStyle(color: Colors.white70, fontSize: 13)),
                      SizedBox(height: 4),
                      Text("4. Open Fruit Ninja (landscape mode)", style: TextStyle(color: Colors.white70, fontSize: 13)),
                      SizedBox(height: 4),
                      Text("5. Tap ▶ Start on the floating pill", style: TextStyle(color: Colors.white70, fontSize: 13)),
                      SizedBox(height: 4),
                      Text("6. Watch it auto-slice fruits! 🍉⚔️", style: TextStyle(color: Colors.white70, fontSize: 13)),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _permCard(String title, String subtitle, bool granted, IconData icon, VoidCallback onFix) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: const Color(0xFF130F26),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: granted ? const Color(0xFF10B981) : const Color(0xFFF59E0B)),
      ),
      child: Row(
        children: [
          Icon(
            granted ? Icons.check_circle : Icons.warning_amber,
            color: granted ? const Color(0xFF10B981) : const Color(0xFFF59E0B),
            size: 22,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: TextStyle(
                  fontWeight: FontWeight.bold, fontSize: 13,
                  color: granted ? const Color(0xFF10B981) : const Color(0xFFF59E0B),
                )),
                Text(subtitle, style: const TextStyle(fontSize: 11, color: Colors.white54)),
              ],
            ),
          ),
          if (!granted)
            TextButton(
              onPressed: onFix,
              child: const Text("Fix", style: TextStyle(fontWeight: FontWeight.bold)),
            ),
        ],
      ),
    );
  }
}
