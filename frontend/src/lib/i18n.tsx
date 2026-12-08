import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'ar' | 'en';

export const translations = {
  ar: {
    // App & Navbar
    appTitle: 'وكيل الرؤية الحاسوبية لتقطيع الفواكه',
    appSubtitle: 'منصة التدريب والتحكم الذاتي في لعبة فروت نينجا',
    navDataset: 'استيراد البيانات',
    navPreview: 'معاينة الصناديق',
    navTraining: 'لوحة التدريب',
    navMetrics: 'المقاييس والرسوم',
    navEvaluation: 'التدقيق الأمني',
    navInference: 'مختبر الرؤية والمسار',
    navSimulator: 'المحاكي المباشر',
    systemOnline: 'النظام متصل',
    systemOffline: 'النظام غير متصل',
    langToggle: 'English',

    // Common
    refresh: 'تحديث الحالة',
    loading: 'جاري التحميل...',
    save: 'حفظ',
    cancel: 'إلغاء',
    status: 'الحالة',
    totalImages: 'إجمالي الصور',
    fruitInstances: 'عينات الفواكه',
    bombInstances: 'عينات القنابل',
    format: 'صيغة البيانات',
    actions: 'الإجراءات',
    passed: 'ناجح',
    failed: 'فاشل',
    running: 'قيد التشغيل',
    idle: 'جاهز / خامل',
    fruit: 'فاكهة',
    bomb: 'قنبلة',
    confidence: 'نسبة الثقة',
    elapsed: 'الوقت المنقضي',

    // Dataset Import Page
    importTitle: 'استيراد مجموعة البيانات وبوابة الجودة',
    importDesc: 'استيراد إطارات اللعبة من المجلد المحلي final_dataset وفحص الجودة وتحويلها إلى صيغة YOLO القياسية.',
    importSource: 'مصدر استيراد البيانات',
    localFolderTab: 'مجلد محلي (Local)',
    kaggleTab: 'تحميل عبر Kaggle API',
    localFolderLabel: 'مسار المجلد المحلي',
    localFolderHelp: 'يستورد مباشرة من المجلد المحلي الذي تم تنزيله دون الحاجة لبيانات اعتماد Kaggle.',
    importBtn: 'استيراد الملفات من المجلد',
    downloadKaggleBtn: 'تحميل عبر Kaggle CLI',
    importing: 'جاري الاستيراد...',
    overviewTitle: 'نظرة عامة على البيانات وحالة الفحص',
    runValidationBtn: 'تشغيل بوابة الجودة والتحويل إلى YOLO',
    validating: 'جاري التحقق والتحويل...',
    qualityGateTitle: 'بروتوكول فحص جودة البيانات والأمان',
    bombReqTitle: 'شرط وجود 100 قنبلة على الأقل',
    bombReqDesc: 'يتطلب وجود 100 صندوق محدد للقنابل على الأقل لضمان تدريب النموذج على تجنب العوائق القاتلة.',
    leakageGuardTitle: 'منع تسريب الإطارات الزمنية المتعاقبة',
    leakageGuardDesc: 'يتم تجميع الإطارات المأخوذة من نفس مقطع الفيديو وتقسيمها بتسلسل (80% تدريب / 10% تحقق / 10% اختبار) لمنع التسريب.',
    classMappingTitle: 'توحيد أصناف الكائنات',
    classMappingDesc: 'يتم توحيد التصنيفات حصرياً إلى 0 = فاكهة و 1 = قنبلة، مع دمج جميع أنواع الفواكه في الصنف 0.',
    filterTitle: 'تصفية الصناديق التالفة والصغيرة',
    filterDesc: 'استبعاد الصناديق الأصغر من 8×8 بكسل أو الإحداثيات السالبة تلقائياً وتوثيقها في سجل الأخطاء.',

    // Preview Page
    previewTitle: 'مستعرض وتسميات البيانات المرئية',
    previewDesc: 'فحص صناديق الإحاطة الحقيقية للفواكه والقنابل عبر أقسام التدريب والتحقق والاختبار.',
    splitTrain: 'مجموعة التدريب (Train)',
    splitVal: 'مجموعة التحقق (Val)',
    splitTest: 'مجموعة الاختبار (Test)',
    filterOnlyBombs: 'عرض الإطارات التي تحتوي قنابل فقط',
    page: 'صفحة',
    of: 'من',
    prevPage: 'السابق',
    nextPage: 'التالي',
    noBoxes: 'لا توجد كائنات محددة في هذا الإطار',

    // Training Page
    trainingTitle: 'مركز التحكم وتدريب النموذج (YOLO)',
    trainingDesc: 'تكوين المعلمات الفائقة وإطلاق تدريب YOLOv8 Nano ومتابعة سجلات التدريب المباشرة عبر SSE.',
    hyperparams: 'المعلمات الفائقة للتدريب (Hyperparameters)',
    architecture: 'بنية النموذج',
    epochs: 'عدد الحقب (Epochs)',
    batchSize: 'حجم الدفعة (Batch Size)',
    imgSize: 'أبعاد الصورة (Image Size)',
    patience: 'حد الصبر للتوقف المبكر (Patience)',
    device: 'وحدة المعالجة (Device)',
    startTraining: 'بدء تدريب YOLO',
    stopTraining: 'إيقاف التدريب',
    trainingInProgress: 'التدريب قيد التشغيل حالياً',
    telemetryTitle: 'القياس المباشر لمهمة التدريب النشطة',
    overallMap: 'متوسط الدقة العام (mAP50)',
    bombRecall: 'نسبة استدعاء القنابل (Bomb Recall)',
    trainingDisabledNotice: 'التدريب معطل: يجب أن تجتاز مجموعة البيانات فحص بوابة الجودة أولاً.',
    terminalTitle: 'سجل تدريب المعالج المباشر (Terminal)',
    terminalFilter: 'تصفية السجلات...',

    // Metrics Page
    metricsTitle: 'مقاييس الأداء ومنحنيات التدريب',
    metricsDesc: 'تحليل منحنيات الخسارة (Loss)، ومصفوفة الالتباس، والدقة ومعدل الاستدعاء لكل صنف.',
    boxLoss: 'خسارة تحديد الصناديق (Box Loss)',
    clsLoss: 'خسارة التصنيف (Class Loss)',
    dflLoss: 'خسارة التوزيع البؤري (DFL Loss)',
    exportWeights: 'تصدير الأوزان المدربة',
    exportOnnx: 'تصدير إلى صيغة ONNX (للمتصفح)',
    exportTflite: 'تصدير إلى صيغة TFLite (للأجهزة المحمولة)',

    // Evaluation Page
    evalTitle: 'التدقيق الأمني واختبار استدعاء القنابل',
    evalDesc: 'التحقق الصارم من استدعاء القنابل (Bomb Recall >= 99%) لمنع قطع القنابل قبل تفعيل التحكم الذاتي.',
    safetyAuditTitle: 'بوابة التدقيق الأمني للتحكم الذاتي',
    safetyAuditDesc: 'شرط السلامة الصارم: نسبة استدعاء القنابل يجب أن تكون >= 99% مع 0 قنابل فائتة (False Negatives).',
    safetyPassMsg: 'اجتاز فحص الأمان بنجاح: تم تفعيل إمكانية التحكم الذاتي الكامل.',
    safetyFailMsg: 'فشل فحص الأمان: نسبة استدعاء القنابل أقل من 99%. التحكم مقفل على وضع المحاكاة الآمنة (Dry-Run).',
    runAuditBtn: 'تشغيل التدقيق الأمني الآن',

    // Playground Page
    playgroundTitle: 'مختبر الرؤية وتخطيط مسارات القطع',
    playgroundDesc: 'رفع صور الإطارات واختبار اكتشاف YOLO وتخطيط مسار السيف الآمن مع تجنب القنابل بمسافة 120 بكسل.',
    uploadImage: 'انقر أو اسحب صورة إطار هنا للاختبار',
    detectionSettings: 'إعدادات الكشف وتخطيط المسار',
    fruitConfLabel: 'عتبة ثقة الفواكه (Fruit Confidence)',
    bombConfLabel: 'عتبة ثقة القنابل (Bomb Confidence)',
    clearanceLabel: 'نصف قطر أمان القنابل (Bomb Clearance Radius)',
    controlModeLabel: 'وضع التحكم',
    dryRunMode: 'محاكاة آمنة (Dry-Run)',
    autonomousMode: 'تحكم ذاتي نشط (Autonomous)',
    runInferenceBtn: 'تحليل الإطار وتخطيط المسار',
    inferenceTime: 'زمن المعالجة',
    detectedFruits: 'فواكه مكتشفة',
    detectedBombs: 'قنابل مكتشفة',
    safePathPlanned: 'تم تخطيط مسار قطع آمن',
    noPathHazard: 'تم إلغاء القطع: وجود قنبلة في منطقة الخطر',

    // Simulator Overlay Page
    simulatorTitle: 'محاكي فروت نينجا المحلي وواجهة المراقبة',
    simulatorDesc: 'بيئة اللعب المستقلة والمغلقة بالكامل دون أي اتصال بخوادم خارجية، مع واجهة رؤية حاسوبية وتحكم فوري.',
    openFullscreen: 'فتح المحاكي في نافذة منفصلة',
    emergencyStop: 'زر التوقف الطارئ (E-STOP)',
    fps: 'معدل الإطارات (FPS)',
    latency: 'زمن الاستجابة',
    objectsInFrame: 'كائنات في الإطار',
    bladeStatus: 'حالة السيف',
    bladeActive: 'سيف نشط',
    bladeIdle: 'سيف متوقف'
  },
  en: {
    // App & Navbar
    appTitle: 'Fruit Vision Agent',
    appSubtitle: 'Autonomous Browser Fruit Ninja Vision & Automation Suite',
    navDataset: 'Dataset Import',
    navPreview: 'Box Preview',
    navTraining: 'Training Control',
    navMetrics: 'Metrics & Loss',
    navEvaluation: 'Safety Audit',
    navInference: 'Vision Playground',
    navSimulator: 'Live Simulator',
    systemOnline: 'System Online',
    systemOffline: 'System Offline',
    langToggle: 'العربية',

    // Common
    refresh: 'Refresh Status',
    loading: 'Loading...',
    save: 'Save',
    cancel: 'Cancel',
    status: 'Status',
    totalImages: 'Total Images',
    fruitInstances: 'Fruit Instances',
    bombInstances: 'Bomb Instances',
    format: 'Format',
    actions: 'Actions',
    passed: 'Passed',
    failed: 'Failed',
    running: 'Running',
    idle: 'Idle',
    fruit: 'Fruit',
    bomb: 'Bomb',
    confidence: 'Confidence',
    elapsed: 'Elapsed',

    // Dataset Import Page
    importTitle: 'Dataset Import & Quality Gate',
    importDesc: 'Import from downloaded final_dataset, run strict quality gate checks, and compile into standardized YOLO format.',
    importSource: 'Import Dataset Source',
    localFolderTab: 'Local Folder',
    kaggleTab: 'Kaggle CLI',
    localFolderLabel: 'Local Folder Path',
    localFolderHelp: 'Imports directly from your pre-downloaded local folder without requiring Kaggle API credentials.',
    importBtn: 'Import from Local Folder',
    downloadKaggleBtn: 'Download via Kaggle CLI',
    importing: 'Importing...',
    overviewTitle: 'Dataset Overview & Validation Status',
    runValidationBtn: 'Run Quality Gate & Convert to YOLO',
    validating: 'Validating Dataset...',
    qualityGateTitle: 'Dataset Quality Gate Protocol',
    bombReqTitle: 'Bomb Annotations Requirement',
    bombReqDesc: 'Requires at least 100 verified bomb bounding boxes to ensure the detector learns lethal obstacle avoidance.',
    leakageGuardTitle: 'Temporal Frame Leakage Guard',
    leakageGuardDesc: 'Adjacent gameplay recording frames are grouped by sequence (80/10/10 split) to prevent train/val data leakage.',
    classMappingTitle: 'Class Mapping Contract',
    classMappingDesc: 'Standardized strictly to 0 = fruit and 1 = bomb. All fruit varieties merged into class 0.',
    filterTitle: 'Corrupt Image & Min-Box Filter',
    filterDesc: 'Boxes smaller than 8×8 pixels, negative dimensions, or unreadable images are excluded and recorded in error logs.',

    // Preview Page
    previewTitle: 'Visual Dataset & Annotation Browser',
    previewDesc: 'Inspect ground-truth bounding box alignments for fruits and bombs across train, val, and test splits.',
    splitTrain: 'Train Split',
    splitVal: 'Val Split',
    splitTest: 'Test Split',
    filterOnlyBombs: 'Show frames with bombs only',
    page: 'Page',
    of: 'of',
    prevPage: 'Previous',
    nextPage: 'Next',
    noBoxes: 'No objects detected in this frame',

    // Training Page
    trainingTitle: 'YOLO Model Training Control Center',
    trainingDesc: 'Configure hyperparameters, launch YOLOv8 Nano training runs, and observe live SSE streaming logs.',
    hyperparams: 'Training Hyperparameters',
    architecture: 'Model Architecture',
    epochs: 'Epochs',
    batchSize: 'Batch Size',
    imgSize: 'Image Size (px)',
    patience: 'Patience (Early Stopping)',
    device: 'Device',
    startTraining: 'Start YOLO Training',
    stopTraining: 'Stop Training',
    trainingInProgress: 'Training in Progress',
    telemetryTitle: 'Active Run Telemetry',
    overallMap: 'Overall mAP50',
    bombRecall: 'Bomb Recall',
    trainingDisabledNotice: 'Dataset Validation Required: Training is disabled until the dataset passes quality gate verification.',
    terminalTitle: 'Live Subprocess Training Terminal',
    terminalFilter: 'Filter logs...',

    // Metrics Page
    metricsTitle: 'Training Metrics & Loss Telemetry',
    metricsDesc: 'Analyze box loss, classification loss, confusion matrix, precision, and recall per class.',
    boxLoss: 'Box Loss',
    clsLoss: 'Classification Loss',
    dflLoss: 'DFL Loss',
    exportWeights: 'Export Model Weights',
    exportOnnx: 'Export to ONNX (Browser)',
    exportTflite: 'Export to TFLite (Mobile / Edge)',

    // Evaluation Page
    evalTitle: 'Held-Out Safety Audit & Bomb Recall Evaluation',
    evalDesc: 'Rigorous safety evaluation enforcing >=99% Bomb Recall before enabling autonomous control.',
    safetyAuditTitle: 'Autonomous Safety Gate',
    safetyAuditDesc: 'Strict safety criterion: Bomb Recall >= 99.0% with 0 Bomb False Negatives.',
    safetyPassMsg: 'Safety Audit Passed: Autonomous control authorization granted.',
    safetyFailMsg: 'Safety Audit Failed: Bomb Recall < 99.0%. Autonomous control locked in Dry-Run mode.',
    runAuditBtn: 'Run Safety Audit Now',

    // Playground Page
    playgroundTitle: 'Vision & Swipe Route Planner Playground',
    playgroundDesc: 'Upload gameplay frames, test YOLO detection, and visualize safe swipe paths with 120px bomb clearance.',
    uploadImage: 'Click or drop a gameplay frame to test',
    detectionSettings: 'Detection & Route Planning Parameters',
    fruitConfLabel: 'Fruit Confidence Threshold',
    bombConfLabel: 'Bomb Confidence Threshold',
    clearanceLabel: 'Bomb Clearance Radius (px)',
    controlModeLabel: 'Control Mode',
    dryRunMode: 'Dry-Run (Simulation Only)',
    autonomousMode: 'Autonomous (Active Control)',
    runInferenceBtn: 'Run Inference & Plan Route',
    inferenceTime: 'Inference Time',
    detectedFruits: 'Detected Fruits',
    detectedBombs: 'Detected Bombs',
    safePathPlanned: 'Safe Swipe Route Planned',
    noPathHazard: 'Hazard Aborted: Bomb in Swipe Corridor',

    // Simulator Overlay Page
    simulatorTitle: 'Local Simulator & Vision Overlay',
    simulatorDesc: 'Self-contained local Fruit Ninja game engine with real-time detection overlay and safety controls.',
    openFullscreen: 'Open Simulator Fullscreen',
    emergencyStop: 'Emergency Stop (E-STOP)',
    fps: 'FPS',
    latency: 'Latency',
    objectsInFrame: 'Objects in Frame',
    bladeStatus: 'Blade Status',
    bladeActive: 'Active Cutting',
    bladeIdle: 'Idle'
  }
};

interface I18nContextType {
  lang: Language;
  t: typeof translations.ar;
  setLang: (l: Language) => void;
  toggleLang: () => void;
  isRTL: boolean;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Default to Arabic ('ar') as requested by user
  const [lang, setLang] = useState<Language>('ar');

  const toggleLang = () => {
    setLang(prev => (prev === 'ar' ? 'en' : 'ar'));
  };

  const isRTL = lang === 'ar';

  useEffect(() => {
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang, isRTL]);

  return (
    <I18nContext.Provider
      value={{
        lang,
        t: translations[lang] as typeof translations.ar,
        setLang,
        toggleLang,
        isRTL
      }}
    >
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
};
