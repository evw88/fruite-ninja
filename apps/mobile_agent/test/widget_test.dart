import 'package:flutter_test/flutter_test.dart';
import 'package:mobile_agent/main.dart';

void main() {
  testWidgets('Fruit Vision Agent smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const FruitVisionMobileApp());
    expect(find.byType(FruitVisionMobileApp), findsOneWidget);
  });
}
