import type { SupportedLocale } from '@shahnati/shared';

export interface NavItemCopy {
  label: string;
  description: string;
}

export interface AppDictionary {
  brandName: string;
  brandEn: string;
  brandTagline: string;
  common: {
    switchLang: string;
    loading: string;
    close: string;
    cancel: string;
    confirm: string;
    save: string;
    backToOverview: string;
    backToHome: string;
    previous: string;
    next: string;
    showingPage: string;
    noData: string;
    previewModeBadge: string;
    collapseSidebar: string;
    expandSidebar: string;
    openMenu: string;
  };
  nav: {
    architecture: string;
    capabilities: string;
    systemStatus: string;
    dashboardLink: string;
    designSystemLink: string;
    groups: {
      operations: string;
      logistics: string;
      financeAndAdmin: string;
      support: string;
    };
    items: {
      overview: NavItemCopy;
      shipments: NavItemCopy;
      orders: NavItemCopy;
      carriers: NavItemCopy;
      rates: NavItemCopy;
      labels: NavItemCopy;
      tracking: NavItemCopy;
      returns: NavItemCopy;
      finance: NavItemCopy;
      reports: NavItemCopy;
      stores: NavItemCopy;
      subscription: NavItemCopy;
      notifications: NavItemCopy;
      members: NavItemCopy;
      settings: NavItemCopy;
      help: NavItemCopy;
      warehouses: NavItemCopy;
      inventory: NavItemCopy;
      products: NavItemCopy;
      boxes: NavItemCopy;
      automation: NavItemCopy;
      codWallet: NavItemCopy;
      transactions: NavItemCopy;
      loyalty: NavItemCopy;
      tickets: NavItemCopy;
      map: NavItemCopy;
    };
  };
  accountMenu: {
    previewUser: string;
    previewRole: string;
    previewNotice: string;
    profile: string;
    preferences: string;
    designSystem: string;
    switchMerchant: string;
    platformAdminLink: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    fullNameLabel: string;
    phoneLabel: string;
    merchantNameLabel: string;
    loginAction: string;
    registerAction: string;
    logoutAction: string;
    noAccount: string;
    hasAccount: string;
    sessionChecking: string;
    genericError: string;
  };
  merchantMgmt: {
    profileTitle: string;
    profileSubtitle: string;
    nameLabel: string;
    slugLabel: string;
    businessTypeLabel: string;
    emailLabel: string;
    phoneLabel: string;
    cityLabel: string;
    addressLabel: string;
    vatLabel: string;
    crLabel: string;
    saveSuccess: string;
    membersTitle: string;
    membersSubtitle: string;
    addMemberBtn: string;
    addMemberTitle: string;
    memberEmailLabel: string;
    roleLabel: string;
    statusLabel: string;
    joinedAtLabel: string;
    actionsLabel: string;
    searchPlaceholder: string;
    removeConfirmTitle: string;
    removeConfirmBody: string;
    removeBtn: string;
    suspendBtn: string;
    activateBtn: string;
    ownerBadge: string;
  };
  admin: {
    shellTitle: string;
    overviewTitle: string;
    overviewSubtitle: string;
    merchantsTitle: string;
    merchantsSubtitle: string;
    merchantDetailTitle: string;
    usersTitle: string;
    usersSubtitle: string;
    auditTitle: string;
    auditSubtitle: string;
    analyticsTitle: string;
    financeTitle: string;
    subscriptionsTitle: string;
    platformAdminsTitle: string;
    merchantWorkspaceLink: string;
    recentAuditTitle: string;
    actorLabel: string;
    actionLabel: string;
    entityLabel: string;
    timestampLabel: string;
    forbiddenTitle: string;
    forbiddenDescription: string;
    suspendModalTitle: string;
    suspendReasonLabel: string;
    reactivateAction: string;
    suspendAction: string;
    deactivateUserAction: string;
    activateUserAction: string;
    membersCountLabel: string;
    lastLoginLabel: string;
    allStatuses: string;
  };
  storesPage: {
    title: string;
    subtitle: string;
    addBtn: string;
    nameLabel: string;
    platformLabel: string;
    externalIdLabel: string;
    urlLabel: string;
    integrationLabel: string;
    testConnBtn: string;
    credsBtn: string;
    credsTitle: string;
    apiKeyLabel: string;
    webhookSecretLabel: string;
  };
  ordersPage: {
    title: string;
    subtitle: string;
    createBtn: string;
    importBtn: string;
    orderNumberLabel: string;
    customerNameLabel: string;
    customerPhoneLabel: string;
    paymentMethodLabel: string;
    totalLabel: string;
    itemNameLabel: string;
    qtyLabel: string;
    unitPriceLabel: string;
    cancelBtn: string;
    cancelReasonLabel: string;
    importTitle: string;
    importSubtitle: string;
    uploadBtn: string;
    fileLabel: string;
    jobsHistoryTitle: string;
    rowsSummary: string;
  };
  carriersPage: {
    title: string;
    subtitle: string;
    availableTitle: string;
    accountsTitle: string;
    demoBadge: string;
    addAccountBtn: string;
    accountLabel: string;
    externalIdLabel: string;
    connectionStatusLabel: string;
    testSimBtn: string;
    disableBtn: string;
    enableBtn: string;
    deleteBtn: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: string;
    capabilitiesTitle: string;
    maxWeightLabel: string;
    credentialsNote: string;
  };
  ratesPage: {
    title: string;
    subtitle: string;
    originCityLabel: string;
    destCityLabel: string;
    weightLabel: string;
    dimensionsLabel: string;
    codAmountLabel: string;
    calculateBtn: string;
    cheapestBadge: string;
    fastestBadge: string;
    balancedBadge: string;
    basePriceLabel: string;
    additionalLabel: string;
    vatLabel: string;
    totalLabel: string;
    etaLabel: string;
    sourceLabel: string;
    expiresLabel: string;
    breakdownTitle: string;
    zonesTab: string;
    compareTab: string;
    demoDisclaimer: string;
  };
  shipmentsPage: {
    title: string;
    subtitle: string;
    createBtn: string;
    searchPlaceholder: string;
    allStatuses: string;
    trackingNumber: string;
    orderNumber: string;
    carrier: string;
    status: string;
    labelStatus: string;
    totalPrice: string;
    actions: string;
    viewBtn: string;
    noShipments: string;
    demoBadge: string;
    customerAddress: string;
    syncOrdersBtn: string;
    pageSizeLabel: string;
    statusLabels: Record<string, string>;
    newTitle: string;
    newSubtitle: string;
    selectOrder: string;
    selectOrderPlaceholder: string;
    pickupAddressSection: string;
    deliveryAddressSection: string;
    nameLabel: string;
    phoneLabel: string;
    countryLabel: string;
    cityLabel: string;
    streetLabel: string;
    calculateQuotesBtn: string;
    calculatingQuotes: string;
    selectQuoteLabel: string;
    submitCreateBtn: string;
    creatingBtn: string;
    backToList: string;
    detailsTitle: string;
    bookShipmentBtn: string;
    bookingShipment: string;
    generateLabelBtn: string;
    generatingLabel: string;
    downloadLabelBtn: string;
    downloadingLabel: string;
    cancelShipmentBtn: string;
    cancellingShipment: string;
    cancelReasonLabel: string;
    confirmCancelBtn: string;
    closeBtn: string;
    statusHistoryTitle: string;
    operationsTitle: string;
    financialSummaryTitle: string;
    addressesTitle: string;
    itemsTitle: string;
    bookingUnknownWarning: string;
    demoLabelNotice: string;
  };
  trackingSection: {
    title: string;
    syncBtn: string;
    syncingBtn: string;
    noEvents: string;
    lastSyncLabel: string;
    syncStatusLabel: string;
    demoSourceBadge: string;
    realSourceBadge: string;
  };
  returnsPage: {
    title: string;
    subtitle: string;
    createBtn: string;
    searchPlaceholder: string;
    allStatuses: string;
    returnNumber: string;
    reasonLabel: string;
    statusLabel: string;
    trackingLabel: string;
    requestedAtLabel: string;
    actions: string;
    viewBtn: string;
    noReturns: string;
    demoBadge: string;
    newTitle: string;
    newSubtitle: string;
    selectShipment: string;
    selectShipmentPlaceholder: string;
    customerNotesLabel: string;
    itemsToReturnTitle: string;
    quantityLabel: string;
    conditionLabel: string;
    submitCreateBtn: string;
    creatingBtn: string;
    backToList: string;
    detailsTitle: string;
    approveBtn: string;
    rejectBtn: string;
    cancelBtn: string;
    receiveBtn: string;
    inspectBtn: string;
    completeBtn: string;
    generateLabelBtn: string;
    downloadLabelBtn: string;
    inspectionNotesLabel: string;
    timelineTitle: string;
    closeBtn: string;
    confirmBtn: string;
  };
  financePage: {
    title: string;
    subtitle: string;
    availableBalance: string;
    pendingCodBalance: string;
    reservedBalance: string;
    transactionsTab: string;
    codTab: string;
    settlementsTab: string;
    amountLabel: string;
    directionLabel: string;
    balanceAfterLabel: string;
    descriptionLabel: string;
    dateLabel: string;
    codExpected: string;
    codCollected: string;
    codRemitted: string;
    statusLabel: string;
    settlementNumber: string;
    netPayout: string;
    downloadStatement: string;
    noData: string;
  };
  adminFinancePage: {
    title: string;
    subtitle: string;
    walletsTab: string;
    settlementsTab: string;
    reconciliationTab: string;
    merchantLabel: string;
    discrepanciesCount: string;
    approveBtn: string;
    payBtn: string;
    paymentRefLabel: string;
    runReconciliationBtn: string;
    noDiscrepancies: string;
  };
  subscriptionsPage: {
    title: string;
    subtitle: string;
    plansTab: string;
    currentTab: string;
    invoicesTab: string;
    subscribeBtn: string;
    switchPlanBtn: string;
    cancelBtn: string;
    statusLabel: string;
    billingCycleLabel: string;
    periodEndLabel: string;
    invoiceNumber: string;
    amountLabel: string;
    noData: string;
  };
  notificationsPage: {
    title: string;
    subtitle: string;
    inboxTab: string;
    preferencesTab: string;
    unreadLabel: string;
    markAllReadBtn: string;
    markReadBtn: string;
    inAppLabel: string;
    emailLabel: string;
    saveBtn: string;
    noNotifications: string;
  };
  adminSubscriptionsPage: {
    title: string;
    subtitle: string;
    plansTab: string;
    subscriptionsTab: string;
    invoicesTab: string;
    createPlanBtn: string;
    recordPaymentBtn: string;
    paymentRefLabel: string;
    activateBtn: string;
    suspendBtn: string;
  };
  analyticsReportsPage: {
    title: string;
    subtitle: string;
    presetLabel: string;
    customFrom: string;
    customTo: string;
    applyBtn: string;
    emptyState: string;
    errorState: string;
    loadingState: string;
    kpis: {
      totalOrders: string;
      totalShipments: string;
      deliveryRate: string;
      shippingCost: string;
      codCollected: string;
      walletAvailable: string;
      returnsTotal: string;
    };
    charts: {
      ordersTrend: string;
      carrierCostComparison: string;
      shipmentDistribution: string;
    };
    reportsSectionTitle: string;
    reportTypeLabel: string;
    exportCsv: string;
    exportXlsx: string;
    exportPdf: string;
    exportsTitle: string;
    downloadBtn: string;
  };
  adminAnalyticsPage: {
    title: string;
    subtitle: string;
    merchantsTotal: string;
    activeSubs: string;
    collectedRevenue: string;
    pendingInvoices: string;
    totalShipments: string;
    operationalHealth: string;
    exportPlatformReport: string;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    dashboardCta: string;
    designSystemCta: string;
  };
  pillars: {
    heading: string;
    items: Array<{ title: string; description: string }>;
  };
  statusPanel: {
    title: string;
    checking: string;
    unreachable: string;
    apiLabel: string;
    dbLabel: string;
    redisLabel: string;
    storageLabel: string;
    timezoneLabel: string;
    currencyLabel: string;
    statusMap: Record<'ok' | 'degraded' | 'up' | 'down' | 'not_configured', string>;
  };
  dashboard: {
    title: string;
    subtitle: string;
    staffTitle: string;
    staffSubtitle: string;
    quickActionsTitle: string;
    recentShipmentsTitle: string;
    recentOrdersTitle: string;
    forbiddenTitle: string;
    forbiddenDescription: string;
    roleBadges: Record<string, string>;
    emptyTitle: string;
    emptyDescription: string;
    emptyAction: string;
    emptySecondaryAction: string;
    futureModuleTitle: string;
    futureModuleDescription: string;
    structureNote: string;
  };
  notFound: {
    code: string;
    title: string;
    description: string;
    action: string;
  };
  designSystem: {
    title: string;
    subtitle: string;
    tabs: {
      controls: string;
      feedback: string;
      data: string;
    };
    sampleTable: {
      colRef: string;
      colType: string;
      colStatus: string;
      emptyText: string;
    };
    sampleModal: {
      trigger: string;
      title: string;
      body: string;
    };
    sampleToast: {
      trigger: string;
      title: string;
      description: string;
    };
  };
  footer: {
    copyright: string;
    phaseNote: string;
  };
  landing: {
    nav: {
      home: string;
      solutions: string;
      calculator: string;
      about: string;
      track: string;
      features: string;
      howItWorks: string;
      getStarted: string;
    };
    hero: {
      badge: string;
      title: string;
      subtitle: string;
      primaryCta: string;
      secondaryCta: string;
      highlights: string[];
    };
    features: {
      eyebrow: string;
      heading: string;
      subheading: string;
      items: Array<{
        title: string;
        description: string;
      }>;
    };
    workflow: {
      eyebrow: string;
      heading: string;
      subheading: string;
      steps: Array<{
        step: string;
        title: string;
        description: string;
      }>;
    };
    ctaBanner: {
      heading: string;
      subtitle: string;
      primaryCta: string;
      secondaryCta: string;
    };
    trust: {
      heading: string;
      items: Array<{
        label: string;
        description: string;
      }>;
    };
    carriers: {
      eyebrow: string;
      heading: string;
      loadingText: string;
      errorText: string;
    };
    faq: {
      eyebrow: string;
      heading: string;
      items: Array<{
        question: string;
        answer: string;
      }>;
    };
  };
}

export const dictionaries: Record<SupportedLocale, AppDictionary> = {
  ar: {
    brandName: 'شحنتي',
    brandEn: 'SHAHNATI',
    brandTagline: 'منصة تجميع وإدارة الشحن المؤسسية',
    common: {
      switchLang: 'English',
      loading: 'جاري التحميل...',
      close: 'إغلاق',
      cancel: 'إلغاء',
      confirm: 'تأكيد',
      save: 'حفظ',
      backToOverview: 'العودة إلى نظرة عامة',
      backToHome: 'العودة إلى الرئيسية',
      previous: 'السابق',
      next: 'التالي',
      showingPage: 'صفحة',
      noData: 'لا توجد بيانات متاحة',
      previewModeBadge: 'نظام الإنتاج',
      collapseSidebar: 'طي القائمة الجانبية',
      expandSidebar: 'توسيع القائمة الجانبية',
      openMenu: 'فتح قائمة التنقل',
    },
    nav: {
      architecture: 'البنية التشغيلية',
      capabilities: 'القدرات الأساسية',
      systemStatus: 'حالة النظام',
      dashboardLink: 'لوحة التحكم',
      designSystemLink: 'القدرات',
      groups: {
        operations: 'العمليات الأساسية',
        logistics: 'الشبكة اللوجستية',
        financeAndAdmin: 'المالية والإدارة',
        support: 'الدعم والمساعدة',
      },
      items: {
        overview: {
          label: 'نظرة عامة',
          description: 'ملخص حالة مساحة العمل والتنقل السريع بين الوحدات.',
        },
        shipments: {
          label: 'الشحنات',
          description: 'إنشاء ومتابعة دورة حياة الشحنات.',
        },
        orders: {
          label: 'الطلبات',
          description: 'إدارة واستيراد طلبات المتاجر الإلكترونية.',
        },
        carriers: {
          label: 'شركات الشحن',
          description: 'إدارة مزودي الشحن والخدمات المرتبطة.',
        },
        rates: {
          label: 'التسعير والمقارنة',
          description: 'مقارنة عروض الأسعار وأوقات التوصيل.',
        },
        labels: {
          label: 'البوالص',
          description: 'إصدار وتحميل بوالص الشحن PDF.',
        },
        tracking: {
          label: 'التتبع',
          description: 'متابعة مسار الشحنات والأحداث الزمنية.',
        },
        returns: {
          label: 'المرتجعات',
          description: 'إدارة طلبات الإرجاع وتكاليفها.',
        },
        finance: {
          label: 'الإدارة المالية',
          description: 'المحفظة، القيود المزدوجة، COD والتسويات.',
        },
        reports: {
          label: 'التقارير',
          description: 'تحليلات الأداء والتكاليف والربحية.',
        },
        stores: {
          label: 'إدارة المتجر',
          description: 'ربط وإدارة المتاجر الإلكترونية.',
        },
        subscription: {
          label: 'الاشتراك والخطة',
          description: 'إدارة باقة الاشتراك والفواتير والاستهلاك.',
        },
        notifications: {
          label: 'الإشعارات',
          description: 'تنبيهات العمليات وتفضيلات القنوات.',
        },
        members: {
          label: 'فريق العمل',
          description: 'إدارة أعضاء المتجر وأدوارهم وصلاحياتهم.',
        },
        settings: {
          label: 'إعدادات المتجر',
          description: 'بيانات النشاط التجاري والإعدادات العامة.',
        },
        help: {
          label: 'دليل الاستخدام',
          description: 'مركز المساعدة والتواصل مع فريق الدعم الفني.',
        },
        warehouses: {
          label: 'المستودعات',
          description: 'إدارة مواقع التخزين ونقاط الاستلام.',
        },
        inventory: {
          label: 'المخزون',
          description: 'متابعة كميات المخزون وتنبيهات النفاد.',
        },
        products: {
          label: 'المنتجات',
          description: 'إدارة كتالوج المنتجات والأوزان والأسعار.',
        },
        boxes: {
          label: 'الصناديق',
          description: 'إدارة مقاسات التغليف والصناديق المعتمدة.',
        },
        automation: {
          label: 'الأتمتة',
          description: 'قواعد الشحن التلقائي وتعيين الناقلين.',
        },
        codWallet: {
          label: 'محفظة الدفع عند الاستلام',
          description: 'متابعة تحصيلات COD والتسويات.',
        },
        transactions: {
          label: 'المعاملات',
          description: 'سجل الحركات المالية والقيود.',
        },
        loyalty: {
          label: 'نقاط الولاء',
          description: 'رصيد النقاط والمكافآت المكتسبة.',
        },
        tickets: {
          label: 'التذاكر',
          description: 'تذاكر الدعم الفني والمتابعة.',
        },
        map: {
          label: 'الخريطة اللوجستية',
          description: 'عرض المستودعات والشحنات على الخريطة التفاعلية.',
        },
      },
    },
    accountMenu: {
      previewUser: 'حساب التاجر',
      previewRole: 'مساحة عمل التاجر',
      previewNotice: 'إدارة حسابك وتفضيلات مساحة العمل.',
      profile: 'الملف الشخصي',
      preferences: 'تفضيلات النظام',
      designSystem: 'الإعدادات العامة',
      switchMerchant: 'تبديل المتجر',
      platformAdminLink: 'لوحة إدارة المنصة',
    },
    auth: {
      loginTitle: 'تسجيل الدخول إلى شحنتي',
      loginSubtitle: 'أدخل بيانات حسابك للوصول إلى لوحة إدارة الشحن.',
      registerTitle: 'إنشاء حساب تاجر جديد',
      registerSubtitle: 'أنشئ حسابك ومساحة عمل متجرك للبدء في إدارة الشحنات.',
      emailLabel: 'البريد الإلكتروني',
      passwordLabel: 'كلمة المرور',
      fullNameLabel: 'الاسم الكامل',
      phoneLabel: 'رقم الجوال (اختياري)',
      merchantNameLabel: 'اسم المتجر / الشركة',
      loginAction: 'تسجيل الدخول',
      registerAction: 'إنشاء الحساب',
      logoutAction: 'تسجيل الخروج',
      noAccount: 'ليس لديك حساب؟ أنشئ حساب تاجر جديد',
      hasAccount: 'لديك حساب بالفعل؟ تسجيل الدخول',
      sessionChecking: 'جاري التحقق من الجلسة...',
      genericError: 'تعذر إتمام الطلب، يرجى التحقق من البيانات والمحاولة مجدداً.',
    },
    merchantMgmt: {
      profileTitle: 'إعدادات وملف التاجر',
      profileSubtitle: 'إدارة بيانات النشاط التجاري، المعرف الفريد (Slug)، ومعلومات التواصل.',
      nameLabel: 'اسم التاجر / المتجر',
      slugLabel: 'المعرف الفريد (Slug)',
      businessTypeLabel: 'نوع النشاط',
      emailLabel: 'البريد الرسمي',
      phoneLabel: 'رقم الهاتف',
      cityLabel: 'المدينة',
      addressLabel: 'العنوان الوطني / التفصيلي',
      vatLabel: 'الرقم الضريبي (VAT)',
      crLabel: 'السجل التجاري',
      saveSuccess: 'تم حفظ بيانات التاجر بنجاح.',
      membersTitle: 'أعضاء فريق التاجر',
      membersSubtitle: 'إدارة المستخدمين المرتبطين بالمتجر وأدوارهم وصلاحياتهم.',
      addMemberBtn: 'إضافة عضو',
      addMemberTitle: 'إضافة عضو إلى التاجر',
      memberEmailLabel: 'البريد الإلكتروني للمستخدم المسجل',
      roleLabel: 'الدور',
      statusLabel: 'الحالة',
      joinedAtLabel: 'تاريخ الانضمام',
      actionsLabel: 'الإجراءات',
      searchPlaceholder: 'بحث بالاسم أو البريد...',
      removeConfirmTitle: 'تأكيد إزالة العضوية',
      removeConfirmBody: 'سيتم فك ارتباط المستخدم بهذا التاجر دون حذف حسابه الشخصي.',
      removeBtn: 'إزالة',
      suspendBtn: 'تعليق',
      activateBtn: 'تفعيل',
      ownerBadge: 'المالك',
    },
    admin: {
      shellTitle: 'إدارة المنصة المركزية',
      overviewTitle: 'لوحة إدارة المنصة',
      overviewSubtitle: 'إدارة التجار والمستخدمين وسجلات التدقيق المركزية.',
      merchantsTitle: 'إدارة التجار',
      merchantsSubtitle: 'عرض وبحث وتصفية حسابات التجار والتحكم بحالتها.',
      merchantDetailTitle: 'تفاصيل التاجر',
      usersTitle: 'إدارة المستخدمين',
      usersSubtitle: 'عرض حسابات المستخدمين وعضوياتهم وتفعيلها أو تعطيلها.',
      auditTitle: 'سجل التدقيق (Audit Logs)',
      auditSubtitle: 'تتبع العمليات الحساسة وتغييرات الحالة والأدوار على مستوى المنصة.',
      analyticsTitle: 'تحليلات المنصة',
      financeTitle: 'المالية والتسويات',
      subscriptionsTitle: 'الاشتراكات والخطط',
      platformAdminsTitle: 'مسؤولو المنصة',
      merchantWorkspaceLink: 'مساحة التاجر',
      recentAuditTitle: 'أحدث سجلات التدقيق',
      actorLabel: 'المنفذ',
      actionLabel: 'الإجراء',
      entityLabel: 'الكيان',
      timestampLabel: 'التوقيت',
      forbiddenTitle: 'غير مصرح بالوصول (403)',
      forbiddenDescription: 'هذه المنطقة مخصصة لمسؤولي المنصة المخولين فقط.',
      suspendModalTitle: 'تعليق حساب التاجر',
      suspendReasonLabel: 'سبب التعليق (مطلوب)',
      reactivateAction: 'إعادة التفعيل',
      suspendAction: 'تعليق التاجر',
      deactivateUserAction: 'تعطيل الحساب',
      activateUserAction: 'تفعيل الحساب',
      membersCountLabel: 'الأعضاء',
      lastLoginLabel: 'آخر دخول',
      allStatuses: 'جميع الحالات',
    },
    storesPage: {
      title: 'إدارة المتاجر',
      subtitle: 'إضافة وإدارة المتاجر الإلكترونية وربطها مع شحنتي.',
      addBtn: 'إضافة متجر',
      nameLabel: 'اسم المتجر',
      platformLabel: 'المنصة',
      externalIdLabel: 'معرف المتجر الخارجي',
      urlLabel: 'رابط المتجر',
      integrationLabel: 'حالة التكامل',
      testConnBtn: 'فحص الاتصال',
      credsBtn: 'بيانات الربط',
      credsTitle: 'حفظ بيانات الربط المشفرة',
      apiKeyLabel: 'مفتاح API / Token',
      webhookSecretLabel: 'سر Webhook / Manager Token',
    },
    ordersPage: {
      title: 'إدارة الطلبات',
      subtitle: 'إنشاء ومتابعة واستيراد طلبات التاجر.',
      createBtn: 'إنشاء طلب',
      importBtn: 'استيراد CSV / XLSX',
      orderNumberLabel: 'رقم الطلب',
      customerNameLabel: 'اسم العميل',
      customerPhoneLabel: 'جوال العميل',
      paymentMethodLabel: 'طريقة الدفع',
      totalLabel: 'الإجمالي (SAR)',
      itemNameLabel: 'اسم المنتج',
      qtyLabel: 'الكمية',
      unitPriceLabel: 'سعر الوحدة',
      cancelBtn: 'إلغاء الطلب',
      cancelReasonLabel: 'سبب الإلغاء',
      importTitle: 'استيراد الطلبات من ملف',
      importSubtitle: 'رفع ملف CSV أو XLSX لمعالجته عبر المهام الخلفية ومنع التكرار.',
      uploadBtn: 'بدء الاستيراد',
      fileLabel: 'ملف الطلبات (.csv أو .xlsx)',
      jobsHistoryTitle: 'سجل مهام الاستيراد',
      rowsSummary: 'النتيجة',
    },
    carriersPage: {
      title: 'شركات الشحن ومحرك التكامل',
      subtitle: 'استعراض مزودي الشحن المتاحين وإدارة حسابات الربط الخاصة بالتاجر.',
      availableTitle: 'مزودو الشحن المتاحون',
      accountsTitle: 'حسابات الشحن المرتبطة بالتاجر',
      demoBadge: 'محاكاة تجريبية (DEMO)',
      addAccountBtn: 'إضافة حساب شحن',
      accountLabel: 'اسم الحساب التعريفي',
      externalIdLabel: 'معرف الحساب الخارجي (اختياري)',
      connectionStatusLabel: 'حالة الاتصال',
      testSimBtn: 'اختبار الاتصال المحاكى',
      disableBtn: 'تعطيل',
      enableBtn: 'تفعيل',
      deleteBtn: 'حذف',
      deleteConfirmTitle: 'تأكيد حذف حساب الشحن',
      deleteConfirmBody: 'سيتم تعطيل الحساب وإزالته من القائمة دون التأثير على السجلات التاريخية.',
      capabilitiesTitle: 'قدرات المزود المدعومة',
      maxWeightLabel: 'الحد الأقصى للوزن (كجم)',
      credentialsNote: 'يتم تشفير بيانات الاعتماد بـ AES-256-GCM ولا تُعرض بعد الحفظ.',
    },
    ratesPage: {
      title: 'حاسبة ومقارنة أسعار الشحن',
      subtitle: 'حساب عروض الأسعار من الخادم ومقارنة التكلفة ومدة التوصيل ومكونات الضريبة.',
      originCityLabel: 'مدينة الاستلام',
      destCityLabel: 'مدينة التسليم',
      weightLabel: 'الوزن الفعلي (كجم)',
      dimensionsLabel: 'الأبعاد سم (طول × عرض × ارتفاع)',
      codAmountLabel: 'مبلغ الدفع عند الاستلام (SAR)',
      calculateBtn: 'حساب ومقارنة الأسعار',
      cheapestBadge: 'الأقل تكلفة',
      fastestBadge: 'الأسرع توصيلاً',
      balancedBadge: 'الأفضل توازناً',
      basePriceLabel: 'الأساسي',
      additionalLabel: 'الإضافات',
      vatLabel: 'الضريبة (VAT)',
      totalLabel: 'الإجمالي',
      etaLabel: 'مدة التوصيل',
      sourceLabel: 'المصدر',
      expiresLabel: 'الصلاحية',
      breakdownTitle: 'تفاصيل مكونات السعر',
      zonesTab: 'مناطق الشحن',
      compareTab: 'مقارنة الأسعار',
      demoDisclaimer: 'الأسعار المعروضة للمزودين التجريبيين (DEMO_SIMULATED) هي أسعار محاكاة وليست عروضاً تجارية حقيقية.',
    },
    shipmentsPage: {
      title: 'الشحنات والملصقات',
      subtitle: 'إدارة دورة حياة الشحنات، الحجز لدى شركات الشحن، وتوليد ملصقات الشحن.',
      createBtn: 'إنشاء شحنة جديدة',
      searchPlaceholder: 'بحث برقم التتبع أو رقم الشحنة أو الطلب...',
      allStatuses: 'جميع الحالات',
      trackingNumber: 'رقم التتبع',
      orderNumber: 'رقم الطلب',
      carrier: 'شركة الشحن',
      status: 'حالة الشحنة',
      labelStatus: 'حالة الملصق',
      totalPrice: 'التكلفة الإجمالية',
      actions: 'إجراءات',
      viewBtn: 'التفاصيل',
      noShipments: 'لا توجد شحنات مطابقة حتى الآن.',
      demoBadge: 'تجريبي DEMO',
      customerAddress: 'عنوان العميل',
      syncOrdersBtn: 'مزامنة الطلبات',
      pageSizeLabel: 'عدد الصفوف',
      statusLabels: {
        DRAFT: 'مسودة',
        PENDING_BOOKING: 'قيد الحجز',
        BOOKING: 'جاري الحجز',
        BOOKED: 'محجوز',
        BOOKING_UNKNOWN: 'حجز غير محدد',
        LABEL_PENDING: 'بوليصة قيد الإنشاء',
        LABEL_READY: 'بوليصة جاهزة',
        FAILED: 'فشل',
        CANCEL_PENDING: 'قيد الإلغاء',
        CANCELLED: 'ملغي',
        PICKED_UP: 'تم الاستلام',
        IN_TRANSIT: 'في الطريق',
        OUT_FOR_DELIVERY: 'خارج للتوصيل',
        DELIVERY_FAILED: 'فشل التوصيل',
        DELIVERED: 'تم التوصيل',
        RETURNED: 'مُرتجع',
      },
      newTitle: 'إنشاء شحنة جديدة',
      newSubtitle: 'اختر طلباً واحسب عروض الأسعار المعتمدة لإنشاء مسودة شحنة.',
      selectOrder: 'الطلب',
      selectOrderPlaceholder: 'اختر طلباً...',
      pickupAddressSection: 'عنوان الاستلام (المرسل)',
      deliveryAddressSection: 'عنوان التسليم (المستلم)',
      nameLabel: 'الاسم',
      phoneLabel: 'رقم الهاتف',
      countryLabel: 'الدولة',
      cityLabel: 'المدينة',
      streetLabel: 'العنوان التفصيلي',
      calculateQuotesBtn: 'حساب عروض الأسعار',
      calculatingQuotes: 'جاري حساب الأسعار...',
      selectQuoteLabel: 'اختر عرض السعر',
      submitCreateBtn: 'إنشاء الشحنة',
      creatingBtn: 'جاري الإنشاء...',
      backToList: 'العودة إلى الشحنات',
      detailsTitle: 'تفاصيل الشحنة',
      bookShipmentBtn: 'حجز الشحنة لدى الناقل',
      bookingShipment: 'جاري الحجز...',
      generateLabelBtn: 'توليد ملصق الشحن (PDF)',
      generatingLabel: 'جاري توليد الملصق...',
      downloadLabelBtn: 'تحميل الملصق',
      downloadingLabel: 'جاري التحميل...',
      cancelShipmentBtn: 'إلغاء الشحنة',
      cancellingShipment: 'جاري الإلغاء...',
      cancelReasonLabel: 'سبب الإلغاء',
      confirmCancelBtn: 'تأكيد الإلغاء',
      closeBtn: 'إغلاق',
      statusHistoryTitle: 'سجل حالات الشحنة',
      operationsTitle: 'سجل العمليات التقنية',
      financialSummaryTitle: 'الملخص المالي',
      addressesTitle: 'عناوين الاستلام والتسليم',
      itemsTitle: 'عناصر الشحنة',
      bookingUnknownWarning: 'نتيجة الحجز غير مؤكدة لدى شركة الشحن (BOOKING_UNKNOWN). يُمنع إعادة الإرسال التلقائي قبل التحقق.',
      demoLabelNotice: 'تنبيه: هذا ملصق شحن تجريبي للمحاكاة فقط (DEMO SIMULATED) ولا يُستخدم للشحن الفعلي.',
    },
    trackingSection: {
      title: 'تتبع الشحنة والأحداث',
      syncBtn: 'تحديث التتبع',
      syncingBtn: 'جاري التحديث...',
      noEvents: 'لا توجد أحداث تتبع مسجلة بعد.',
      lastSyncLabel: 'آخر مزامنة',
      syncStatusLabel: 'حالة المزامنة',
      demoSourceBadge: 'تتبع تجريبي DEMO',
      realSourceBadge: 'حقيقي',
    },
    returnsPage: {
      title: 'إدارة المرتجعات (RMA)',
      subtitle: 'إنشاء ومتابعة طلبات الإرجاع وفحصها وإصدار ملصقات الإرجاع.',
      createBtn: 'طلب إرجاع جديد',
      searchPlaceholder: 'بحث برقم المرتجع أو السبب أو رقم التتبع...',
      allStatuses: 'جميع الحالات',
      returnNumber: 'رقم المرتجع',
      reasonLabel: 'سبب الإرجاع',
      statusLabel: 'الحالة',
      trackingLabel: 'تتبع الإرجاع',
      requestedAtLabel: 'تاريخ الطلب',
      actions: 'إجراءات',
      viewBtn: 'التفاصيل',
      noReturns: 'لا توجد طلبات إرجاع مطابقة.',
      demoBadge: 'تجريبي DEMO',
      newTitle: 'إنشاء طلب إرجاع جديد',
      newSubtitle: 'اختر الشحنة والكميات المطلوب إرجاعها (ضمن الحدود المشحونة).',
      selectShipment: 'الشحنة الأصلية',
      selectShipmentPlaceholder: 'اختر شحنة...',
      customerNotesLabel: 'ملاحظات إضافية',
      itemsToReturnTitle: 'المنتجات والكميات',
      quantityLabel: 'الكمية المرتجعة',
      conditionLabel: 'الحالة (اختياري)',
      submitCreateBtn: 'إرسال طلب الإرجاع',
      creatingBtn: 'جاري الإرسال...',
      backToList: 'العودة إلى المرتجعات',
      detailsTitle: 'تفاصيل المرتجع',
      approveBtn: 'موافقة',
      rejectBtn: 'رفض',
      cancelBtn: 'إلغاء',
      receiveBtn: 'تأكيد الاستلام',
      inspectBtn: 'تسجيل الفحص',
      completeBtn: 'إتمام المرتجع',
      generateLabelBtn: 'إصدار ملصق الإرجاع (PDF)',
      downloadLabelBtn: 'تحميل ملصق الإرجاع',
      inspectionNotesLabel: 'ملاحظات الفحص',
      timelineTitle: 'سجل حالات المرتجع',
      closeBtn: 'إغلاق',
      confirmBtn: 'تأكيد',
    },
    financePage: {
      title: 'المالية والمحفظة والتسويات',
      subtitle: 'متابعة الرصيد المستحق، تحصيلات الدفع عند الاستلام، وكشوفات التسوية من دفتر الأستاذ.',
      availableBalance: 'الرصيد المتاح',
      pendingCodBalance: 'COD قيد التحويل',
      reservedBalance: 'الرصيد المحجوز للتسوية',
      transactionsTab: 'سجل المعاملات',
      codTab: 'تحصيلات COD',
      settlementsTab: 'التسويات المالية',
      amountLabel: 'المبلغ',
      directionLabel: 'الاتجاه',
      balanceAfterLabel: 'الرصيد بعد العملية',
      descriptionLabel: 'الوصف',
      dateLabel: 'التاريخ',
      codExpected: 'المتوقع',
      codCollected: 'المحصل',
      codRemitted: 'المحول',
      statusLabel: 'الحالة',
      settlementNumber: 'رقم التسوية',
      netPayout: 'صافي التحويل',
      downloadStatement: 'تحميل كشف التسوية',
      noData: 'لا توجد سجلات مالية حالياً.',
    },
    adminFinancePage: {
      title: 'الإدارة المالية المركزية',
      subtitle: 'أرصدة التجار، اعتماد التسويات، والمطابقة المحاسبية لدفتر الأستاذ.',
      walletsTab: 'محافظ التجار',
      settlementsTab: 'التسويات',
      reconciliationTab: 'المطابقة المحاسبية',
      merchantLabel: 'التاجر',
      discrepanciesCount: 'عدد الفروقات المكتشفة',
      approveBtn: 'اعتماد',
      payBtn: 'تسجيل الدفع',
      paymentRefLabel: 'مرجع الحوالة البنكية',
      runReconciliationBtn: 'تشغيل المطابقة',
      noDiscrepancies: 'لا توجد فروقات بين دفتر الأستاذ والأرصدة.',
    },
    subscriptionsPage: {
      title: 'الاشتراكات والخطط والفواتير',
      subtitle: 'إدارة باقة الاشتراك الحالية، حدود الاستخدام، وسجل الفواتير.',
      plansTab: 'الباقات المتاحة',
      currentTab: 'الاشتراك الحالي',
      invoicesTab: 'الفواتير والمدفوعات',
      subscribeBtn: 'ابدأ الاشتراك',
      switchPlanBtn: 'تغيير الباقة',
      cancelBtn: 'إلغاء الاشتراك',
      statusLabel: 'الحالة',
      billingCycleLabel: 'دورة الفوترة',
      periodEndLabel: 'نهاية الفترة',
      invoiceNumber: 'رقم الفاتورة',
      amountLabel: 'المبلغ',
      noData: 'لا توجد بيانات اشتراك أو فواتير حالياً.',
    },
    notificationsPage: {
      title: 'مركز الإشعارات والتفضيلات',
      subtitle: 'متابعة تنبيهات الاشتراكات والفواتير والشحنات وإدارة قنوات الإرسال.',
      inboxTab: 'الإشعارات',
      preferencesTab: 'تفضيلات الإشعارات',
      unreadLabel: 'غير مقروء',
      markAllReadBtn: 'تحديد الكل كمقروء',
      markReadBtn: 'تحديد كمقروء',
      inAppLabel: 'داخل التطبيق',
      emailLabel: 'البريد الإلكتروني',
      saveBtn: 'حفظ',
      noNotifications: 'لا توجد إشعارات حالياً.',
    },
    adminSubscriptionsPage: {
      title: 'إدارة خطط واشتراكات المنصة',
      subtitle: 'إنشاء وتعديل الباقات، متابعة اشتراكات التجار، وتسجيل المدفوعات اليدوية.',
      plansTab: 'الخطط',
      subscriptionsTab: 'اشتراكات التجار',
      invoicesTab: 'الفواتير',
      createPlanBtn: 'إنشاء خطة جديدة',
      recordPaymentBtn: 'تسجيل سداد يدوي',
      paymentRefLabel: 'مرجع السداد',
      activateBtn: 'تفعيل',
      suspendBtn: 'تعليق',
    },
    analyticsReportsPage: {
      title: 'التحليلات والتقارير',
      subtitle: 'مؤشرات الأداء الحقيقية للطلبات والشحنات والمحفظة وتصدير التقارير',
      presetLabel: 'الفترة الزمنية',
      customFrom: 'من تاريخ',
      customTo: 'إلى تاريخ',
      applyBtn: 'تطبيق',
      emptyState: 'لا توجد بيانات ضمن الفترة الزمنية المحددة',
      errorState: 'تعذر تحميل بيانات التحليلات، يرجى المحاولة مجدداً',
      loadingState: 'جاري تحميل التحليلات...',
      kpis: {
        totalOrders: 'إجمالي الطلبات',
        totalShipments: 'إجمالي الشحنات',
        deliveryRate: 'معدل التسليم',
        shippingCost: 'تكلفة الشحن',
        codCollected: 'تحصيل الدفع عند الاستلام',
        walletAvailable: 'الرصيد المتاح',
        returnsTotal: 'طلبات الإرجاع',
      },
      charts: {
        ordersTrend: 'تطور الطلبات',
        carrierCostComparison: 'التكلفة حسب شركة الشحن',
        shipmentDistribution: 'توزيع حالات الشحنات',
      },
      reportsSectionTitle: 'محرك التقارير والتصدير',
      reportTypeLabel: 'نوع التقرير',
      exportCsv: 'تصدير CSV',
      exportXlsx: 'تصدير XLSX',
      exportPdf: 'تصدير PDF',
      exportsTitle: 'سجل عمليات التصدير',
      downloadBtn: 'تنزيل',
    },
    adminAnalyticsPage: {
      title: 'تحليلات المنصة المركزية',
      subtitle: 'نظرة شاملة على التجار والعمليات وإيرادات الاشتراكات وصحة البنية التحتية',
      merchantsTotal: 'إجمالي التجار',
      activeSubs: 'الاشتراكات النشطة',
      collectedRevenue: 'إيرادات الاشتراكات المحصلة',
      pendingInvoices: 'فواتير مفتوحة (غير محصلة)',
      totalShipments: 'إجمالي الشحنات',
      operationalHealth: 'الصحة التشغيلية',
      exportPlatformReport: 'تصدير تقرير المنصة',
    },
    hero: {
      badge: 'منصة تجميع الشحن للسوق السعودي',
      title: 'إدارة مركزية لشركات الشحن والعمليات اللوجستية في السوق السعودي',
      subtitle:
        'منصة شحنتي توحّد مقارنة الأسعار، إصدار البوالص، تتبع الشحنات، وإدارة الدفع عند الاستلام والتسويات المالية في نظام واحد دقيق ومبني للمتاجر والشركات.',
      primaryCta: 'ابدأ مجاناً',
      secondaryCta: 'تسجيل الدخول',
      dashboardCta: 'لوحة التحكم',
      designSystemCta: 'اكتشف المزايا',
    },
    pillars: {
      heading: 'ركائز المنصة الهندسية',
      items: [
        {
          title: 'تعدد المستأجرين وعزل البيانات',
          description: 'فصل كامل لبيانات كل تاجر ومتاجره ومحافظه وبوالصه على مستوى الخادم وقاعدة البيانات.',
        },
        {
          title: 'محرك ربط شركات الشحن الموحد',
          description: 'واجهة CarrierAdapter قياسية لمقارنة الأسعار، إصدار البوالص، وتتبع الشحنات من لوحة واحدة.',
        },
        {
          title: 'نظام مالي مزدوج القيد بالريال السعودي',
          description: 'تسجيل ذري للقيود المحاسبية وفصل أموال التجار عن إيرادات المنصة ومستحقات الناقلين.',
        },
      ],
    },
    statusPanel: {
      title: 'الحالة الحية للبنية التحتية (Live Health)',
      checking: 'جاري فحص اتصال الخادم...',
      unreachable: 'تعذر الاتصال بخادم API المحلي',
      apiLabel: 'خادم API',
      dbLabel: 'قاعدة البيانات (PostgreSQL)',
      redisLabel: 'قوائم الانتظار (Redis / BullMQ)',
      storageLabel: 'تخزين البوالص (Supabase)',
      timezoneLabel: 'المنطقة الزمنية',
      currencyLabel: 'العملة الافتراضية',
      statusMap: {
        ok: 'يعمل',
        degraded: 'متدهور جزئياً',
        up: 'متصل',
        down: 'غير متصل',
        not_configured: 'غير مهيأ بعد',
      },
    },
    dashboard: {
      title: 'لوحة تحكم التاجر',
      subtitle: 'نظرة شاملة على أداء الشحنات، الطلبات، والمحفظة المالية لمتجرك.',
      staffTitle: 'مساحة عمل الموظف',
      staffSubtitle: 'العمليات التشغيلية اليومية المسموح بها وفق صلاحياتك.',
      quickActionsTitle: 'إجراءات سريعة',
      recentShipmentsTitle: 'أحدث الشحنات',
      recentOrdersTitle: 'أحدث الطلبات',
      forbiddenTitle: 'غير مصرح بالوصول (403)',
      forbiddenDescription: 'لا تملك الصلاحية اللازمة للوصول إلى هذه الصفحة أو تنفيذ هذا الإجراء.',
      roleBadges: {
        SUPER_ADMIN: 'مدير النظام العام',
        ADMIN: 'مدير المنصة',
        MERCHANT: 'مالك المتجر',
        MERCHANT_STAFF: 'موظف المتجر',
      },
      emptyTitle: 'مساحة العمل جاهزة لاستقبال عملياتك',
      emptyDescription:
        'اربط متجرك وابدأ بمقارنة أسعار شركات الشحن وإصدار البوالص وتتبع الشحنات والتسويات المالية من مكان واحد.',
      emptyAction: 'إنشاء شحنة جديدة',
      emptySecondaryAction: 'ربط متجر جديد',
      futureModuleTitle: 'الوحدة جاهزة للتشغيل',
      futureModuleDescription:
        'يمكنك إدارة عمليات هذا القسم مباشرة من خلال أدوات لوحة التحكم.',
      structureNote: 'وحدة تشغيلية متصلة بالنظام.',
    },
    notFound: {
      code: '404',
      title: 'الصفحة غير موجودة',
      description: 'تعذر العثور على المسار المطلوب داخل منصة شحنتي. تأكد من الرابط أو عُد إلى لوحة التحكم.',
      action: 'العودة إلى لوحة التحكم',
    },
    designSystem: {
      title: 'نظام التصميم (SHAHNATI Design System)',
      subtitle: 'مكتبة المكونات الأساسية، حقول النماذج، الجداول، وحالات التفاعل باللغتين العربية والإنجليزية.',
      tabs: {
        controls: 'الأزرار والنماذج',
        feedback: 'التنبيهات والنوافذ',
        data: 'الجداول والحالات الفارغة',
      },
      sampleTable: {
        colRef: 'المرجع الهيكلي',
        colType: 'نوع المكون',
        colStatus: 'حالة الجاهزية',
        emptyText: 'جدول مهيأ للربط بالبيانات الحقيقية لاحقاً',
      },
      sampleModal: {
        trigger: 'فتح نافذة حوار (Modal)',
        title: 'نموذج نافذة تفاعلية',
        body: 'تدعم هذه النافذة الإغلاق بزر Escape، وضبط التركيز، والاتجاهين RTL وLTR تلقائياً.',
      },
      sampleToast: {
        trigger: 'عرض إشعار Toast',
        title: 'تم التحقق من الإشعار',
        description: 'مكون الإشعارات يعمل بتناسق كامل مع الاتجاهين العربي والإنجليزي.',
      },
    },
    footer: {
      copyright: '© شحنتي — منصة تجميع وإدارة خدمات الشحن',
      phaseNote: 'جميع الحقوق محفوظة • المملكة العربية السعودية',
    },
    landing: {
      nav: {
        home: 'الرئيسية',
        solutions: 'الحلول',
        calculator: 'حاسبة الأسعار',
        about: 'قصتنا',
        track: 'تتبع شحنتك',
        features: 'المزايا',
        howItWorks: 'كيف تعمل المنصة',
        getStarted: 'إنشاء حساب',
      },
      hero: {
        badge: 'مصممة للتجارة الإلكترونية والشركات في المملكة',
        title: 'أدِر جميع شركات الشحن وبوالص التوصيل من لوحة واحدة',
        subtitle:
          'قارن أسعار الشحن الفورية، أصدر البوالص بضغطة زر، تتبع شحناتك لحظياً، واضبط تحصيل الدفع عند الاستلام والمحفظة المالية بالريال السعودي دون تعقيد.',
        primaryCta: 'إنشاء حساب تاجر',
        secondaryCta: 'تسجيل الدخول',
        highlights: [
          'مقارنة أسعار فورية',
          'بوالص PDF جاهزة للطباعة',
          'إدارة الدفع عند الاستلام COD',
          'تقارير مالية وتشغيلية دقيقة',
        ],
      },
      features: {
        eyebrow: 'قدرات المنصة',
        heading: 'كل ما تحتاجه لتشغيل عمليات الشحن باحترافية',
        subheading:
          'من استيراد الطلبات وحتى تسوية المستحقات المالية، تجمع شحنتي أدوات التشغيل اللوجستي والمالي في واجهة موحدة وسريعة.',
        items: [
          {
            title: 'مقارنة الأسعار والناقلين',
            description:
              'احصل على عروض أسعار فورية من شركات الشحن المتاحة واختر الأنسب من حيث التكلفة ومدة التوصيل لكل شحنة.',
          },
          {
            title: 'إصدار البوالص الفوري',
            description:
              'أصدر بوالص الشحن بصيغة PDF واحفظها بأمان مع إمكانية الطباعة وإعادة التنزيل في أي وقت.',
          },
          {
            title: 'تتبع الشحنات والمرتجعات',
            description:
              'راقب مسار كل شحنة وتحديثات الحالة لحظياً، وأدِر طلبات الاسترجاع وتكاليفها بشفافية كاملة.',
          },
          {
            title: 'محفظة مالية وقيود مزدوجة',
            description:
              'نظام محاسبي دقيق بالريال السعودي يفصل أرصدة التاجر ومستحقات الدفع عند الاستلام وتكاليف الشحن والرسوم.',
          },
          {
            title: 'إدارة المتاجر والطلبات',
            description:
              'ادعم أكثر من متجر إلكتروني ضمن مساحة عمل معزولة، واستورد الطلبات وجهّزها للشحن في خطوات سريعة.',
          },
          {
            title: 'التقارير والتحليلات',
            description:
              'لوحات تحليلية لمتابعة معدلات التسليم، أداء الناقلين، وتكاليف الشحن والربحية لدعم قراراتك.',
          },
        ],
      },
      workflow: {
        eyebrow: 'آلية العمل',
        heading: 'ابدأ الشحن في ثلاث خطوات واضحة',
        subheading: 'انطلق من تسجيل حسابك إلى إصدار أول بوليصة شحن خلال دقائق.',
        steps: [
          {
            step: '01',
            title: 'أنشئ حسابك وأضف متجرك',
            description: 'سجّل بيانات نشاطك التجاري وأعدّ عنوان الاستلام وتفاصيل المتجر في مساحة عمل خاصة وآمنة.',
          },
          {
            step: '02',
            title: 'قارن الأسعار واختر الناقل',
            description: 'أدخل تفاصيل الشحنة أو استورد الطلب لتستعرض خيارات شركات الشحن المتاحة وأسعارها الفورية.',
          },
          {
            step: '03',
            title: 'أصدر البوليصة وتابع التسليم',
            description: 'اطبع بوليصة الشحن وتابع حالة التوصيل والتحصيل المالي مباشرة من لوحة التحكم.',
          },
          {
            step: '04',
            title: 'أضف أعضاء فريقك',
            description: 'ادعُ فريق العمل وحدد صلاحياتهم بدقة لإدارة الشحنات والطلبات بأمان.',
          },
          {
            step: '05',
            title: 'احصل على تقاريرك المالية',
            description: 'راجع تقارير الأداء وتكاليف الشحن وتسويات الدفع عند الاستلام بالريال السعودي.',
          },
        ],
      },
      ctaBanner: {
        heading: 'جاهز لتوحيد عمليات الشحن في متجرك؟',
        subtitle: 'أنشئ حسابك الآن وابدأ بإدارة شحناتك وبوالصك وتسوياتك المالية من منصة واحدة.',
        primaryCta: 'ابدأ الآن',
        secondaryCta: 'الدخول إلى لوحة التحكم',
      },
      trust: {
        heading: 'موثوقية وأمان على مستوى المؤسسات',
        items: [
          { label: 'لا يحتاج بطاقة ائتمان', description: 'ابدأ مجاناً وأنشئ مساحة عمل متجرك خلال دقائق.' },
          { label: 'مشفر ومعزول بالكامل', description: 'عزل تام لبيانات كل تاجر ومحفظته المالية.' },
          { label: 'دعم فني مخصص', description: 'فريق دعم سعودي لمساعدتك في الربط والتشغيل.' },
        ],
      },
      carriers: {
        eyebrow: 'شبكة الناقلين',
        heading: 'شركاء الشحن المعتمدون',
        loadingText: 'جاري تحميل شركات الشحن...',
        errorText: 'تعذر تحميل قائمة الناقلين حالياً.',
      },
      faq: {
        eyebrow: 'الأسئلة الشائعة',
        heading: 'إجابات سريعة حول شحنتي',
        items: [
          {
            question: 'كيف يتم احتساب أسعار الشحن؟',
            answer: 'يتم جلب عروض الأسعار مباشرة من شركات الشحن بناءً على الوزن والأبعاد والمدن، مع عرض السعر النهائي شامل الضريبة.',
          },
          {
            question: 'هل تدعم المنصة الدفع عند الاستلام (COD)؟',
            answer: 'نعم، تتبع شحنتي تحصيلات الدفع عند الاستلام وتسويتها في محفظتك المالية بالريال السعودي بقيود محاسبية دقيقة.',
          },
          {
            question: 'كم متجراً يمكنني ربطه في حساب واحد؟',
            answer: 'يمكنك إدارة أكثر من متجر إلكتروني ضمن مساحة عمل التاجر بحسب باقة الاشتراك المختارة.',
          },
          {
            question: 'هل يمكنني إضافة موظفين بصلاحيات محدودة؟',
            answer: 'نعم، يمكنك دعوة موظفي المتجر بدور موظف (MERCHANT_STAFF) لإدارة الشحنات والطلبات دون الوصول إلى المالية أو الإعدادات الحساسة.',
          },
          {
            question: 'كيف تضمنون أمان بيانات متجري؟',
            answer: 'تعتمد المنصة على عزل كامل للبيانات على مستوى الخادم (Tenant Isolation) مع تشفير الجلسات وسجل تدقيق شامل.',
          },
        ],
      },
    },
  },
  en: {
    brandName: 'Shahnati',
    brandEn: 'SHAHNATI',
    brandTagline: 'Enterprise Shipping Aggregation Platform',
    common: {
      switchLang: 'العربية',
      loading: 'Loading...',
      close: 'Close',
      cancel: 'Cancel',
      confirm: 'Confirm',
      save: 'Save',
      backToOverview: 'Back to Overview',
      backToHome: 'Back to Home',
      previous: 'Previous',
      next: 'Next',
      showingPage: 'Page',
      noData: 'No data available',
      previewModeBadge: 'Production',
      collapseSidebar: 'Collapse sidebar',
      expandSidebar: 'Expand sidebar',
      openMenu: 'Open navigation menu',
    },
    nav: {
      architecture: 'Architecture',
      capabilities: 'Capabilities',
      systemStatus: 'System Status',
      dashboardLink: 'Dashboard',
      designSystemLink: 'Features',
      groups: {
        operations: 'Core Operations',
        logistics: 'Logistics Network',
        financeAndAdmin: 'Finance & Admin',
        support: 'Support & Help',
      },
      items: {
        overview: {
          label: 'Overview',
          description: 'Workspace shell overview and structural navigation.',
        },
        shipments: {
          label: 'Shipments',
          description: 'Create and track full shipment lifecycles.',
        },
        orders: {
          label: 'Orders',
          description: 'Manage and import e-commerce orders.',
        },
        carriers: {
          label: 'Carriers',
          description: 'Configure shipping providers and services.',
        },
        rates: {
          label: 'Rates & Comparison',
          description: 'Compare carrier rates and delivery SLAs.',
        },
        labels: {
          label: 'Labels',
          description: 'Generate and download PDF shipping labels.',
        },
        tracking: {
          label: 'Tracking',
          description: 'Monitor shipment timelines and events.',
        },
        returns: {
          label: 'Returns',
          description: 'Manage return requests and return costs.',
        },
        finance: {
          label: 'Finance & Ledger',
          description: 'Wallet, double-entry ledger, COD, and settlements.',
        },
        reports: {
          label: 'Reports',
          description: 'Operational, cost, and margin analytics.',
        },
        stores: {
          label: 'Store Management',
          description: 'Connect and manage online storefronts.',
        },
        subscription: {
          label: 'Subscription & Plan',
          description: 'Manage your subscription tier, billing, and usage.',
        },
        notifications: {
          label: 'Notifications',
          description: 'Operational alerts and delivery preferences.',
        },
        members: {
          label: 'Team Members',
          description: 'Manage store team members, roles, and access.',
        },
        settings: {
          label: 'Store Settings',
          description: 'Business profile and workspace preferences.',
        },
        help: {
          label: 'User Guide & Help',
          description: 'Help center and technical support.',
        },
        warehouses: {
          label: 'Warehouses',
          description: 'Manage storage locations and pickup points.',
        },
        inventory: {
          label: 'Inventory',
          description: 'Track stock levels and low-stock alerts.',
        },
        products: {
          label: 'Products',
          description: 'Manage product catalog, SKUs, and weights.',
        },
        boxes: {
          label: 'Boxes & Packaging',
          description: 'Manage packaging dimensions and weight limits.',
        },
        automation: {
          label: 'Automation',
          description: 'Automated shipping and carrier assignment rules.',
        },
        codWallet: {
          label: 'COD Wallet',
          description: 'Track Cash-on-Delivery collections.',
        },
        transactions: {
          label: 'Transactions',
          description: 'Financial ledger and wallet transactions.',
        },
        loyalty: {
          label: 'Loyalty Points',
          description: 'Points balance and rewards history.',
        },
        tickets: {
          label: 'Support Tickets',
          description: 'Open and track support tickets.',
        },
        map: {
          label: 'Logistics Map',
          description: 'Interactive map of warehouses and shipments.',
        },
      },
    },
    accountMenu: {
      previewUser: 'Merchant Account',
      previewRole: 'Merchant Workspace',
      previewNotice: 'Manage your account and workspace preferences.',
      profile: 'Profile',
      preferences: 'Preferences',
      designSystem: 'General Settings',
      switchMerchant: 'Switch Store',
      platformAdminLink: 'Platform Admin',
    },
    auth: {
      loginTitle: 'Sign in to Shahnati',
      loginSubtitle: 'Enter your credentials to access your shipping workspace.',
      registerTitle: 'Create Merchant Account',
      registerSubtitle: 'Register your user account and primary merchant workspace.',
      emailLabel: 'Email Address',
      passwordLabel: 'Password',
      fullNameLabel: 'Full Name',
      phoneLabel: 'Phone Number (Optional)',
      merchantNameLabel: 'Store / Company Name',
      loginAction: 'Sign In',
      registerAction: 'Create Account',
      logoutAction: 'Sign Out',
      noAccount: "Don't have an account? Create merchant account",
      hasAccount: 'Already have an account? Sign in',
      sessionChecking: 'Verifying session...',
      genericError: 'Unable to complete request. Please check your details and try again.',
    },
    merchantMgmt: {
      profileTitle: 'Merchant Profile & Settings',
      profileSubtitle: 'Manage business details, unique slug, and contact information.',
      nameLabel: 'Merchant / Store Name',
      slugLabel: 'Unique Slug',
      businessTypeLabel: 'Business Type',
      emailLabel: 'Business Email',
      phoneLabel: 'Phone Number',
      cityLabel: 'City',
      addressLabel: 'Address',
      vatLabel: 'VAT Number',
      crLabel: 'CR Number',
      saveSuccess: 'Merchant profile updated successfully.',
      membersTitle: 'Merchant Team Members',
      membersSubtitle: 'Manage team members, roles, and access status for this merchant.',
      addMemberBtn: 'Add Member',
      addMemberTitle: 'Add Member to Merchant',
      memberEmailLabel: 'Registered User Email',
      roleLabel: 'Role',
      statusLabel: 'Status',
      joinedAtLabel: 'Joined At',
      actionsLabel: 'Actions',
      searchPlaceholder: 'Search by name or email...',
      removeConfirmTitle: 'Confirm Member Removal',
      removeConfirmBody: 'This removes the user membership from this merchant without deleting their account.',
      removeBtn: 'Remove',
      suspendBtn: 'Suspend',
      activateBtn: 'Activate',
      ownerBadge: 'Owner',
    },
    admin: {
      shellTitle: 'Platform Administration',
      overviewTitle: 'Platform Admin Overview',
      overviewSubtitle: 'Manage platform merchants, users, and immutable audit logs.',
      merchantsTitle: 'Merchants Management',
      merchantsSubtitle: 'Search, filter, inspect, and control merchant account statuses.',
      merchantDetailTitle: 'Merchant Details',
      usersTitle: 'Users Management',
      usersSubtitle: 'Inspect user accounts, memberships, and activate or deactivate access.',
      auditTitle: 'Audit Logs',
      auditSubtitle: 'Track sensitive actions, status updates, and role changes across the platform.',
      analyticsTitle: 'Platform Analytics',
      financeTitle: 'Platform Finance',
      subscriptionsTitle: 'Subscriptions & Plans',
      platformAdminsTitle: 'Platform Admins',
      merchantWorkspaceLink: 'Merchant Workspace',
      recentAuditTitle: 'Recent Audit Logs',
      actorLabel: 'Actor',
      actionLabel: 'Action',
      entityLabel: 'Entity',
      timestampLabel: 'Timestamp',
      forbiddenTitle: 'Access Denied (403)',
      forbiddenDescription: 'This area is restricted to authorized platform administrators.',
      suspendModalTitle: 'Suspend Merchant Account',
      suspendReasonLabel: 'Suspension Reason (Required)',
      reactivateAction: 'Reactivate',
      suspendAction: 'Suspend Merchant',
      deactivateUserAction: 'Deactivate',
      activateUserAction: 'Activate',
      membersCountLabel: 'Members',
      lastLoginLabel: 'Last Login',
      allStatuses: 'All Statuses',
    },
    storesPage: {
      title: 'Stores Management',
      subtitle: 'Connect and manage online storefronts and integration readiness.',
      addBtn: 'Add Store',
      nameLabel: 'Store Name',
      platformLabel: 'Platform',
      externalIdLabel: 'External Store ID',
      urlLabel: 'Store URL',
      integrationLabel: 'Integration Status',
      testConnBtn: 'Test Connection',
      credsBtn: 'Credentials',
      credsTitle: 'Save Encrypted Credentials',
      apiKeyLabel: 'API Key / Access Token',
      webhookSecretLabel: 'Webhook Secret / Manager Token',
    },
    ordersPage: {
      title: 'Orders Management',
      subtitle: 'Create, filter, manage, and import merchant orders.',
      createBtn: 'Create Order',
      importBtn: 'Import CSV / XLSX',
      orderNumberLabel: 'Order Number',
      customerNameLabel: 'Customer Name',
      customerPhoneLabel: 'Customer Phone',
      paymentMethodLabel: 'Payment Method',
      totalLabel: 'Total (SAR)',
      itemNameLabel: 'Item Name',
      qtyLabel: 'Qty',
      unitPriceLabel: 'Unit Price',
      cancelBtn: 'Cancel Order',
      cancelReasonLabel: 'Cancellation Reason',
      importTitle: 'Import Orders from File',
      importSubtitle: 'Upload a CSV or XLSX file for idempotent background processing.',
      uploadBtn: 'Start Import',
      fileLabel: 'Orders File (.csv or .xlsx)',
      jobsHistoryTitle: 'Import Jobs History',
      rowsSummary: 'Summary',
    },
    carriersPage: {
      title: 'Shipping Carriers & Integration Engine',
      subtitle: 'Browse available carriers and manage your merchant carrier accounts.',
      availableTitle: 'Available Carriers',
      accountsTitle: 'Merchant Carrier Accounts',
      demoBadge: 'DEMO / Simulated',
      addAccountBtn: 'Add Carrier Account',
      accountLabel: 'Account Label',
      externalIdLabel: 'External Account ID (Optional)',
      connectionStatusLabel: 'Connection Status',
      testSimBtn: 'Test Simulated Connection',
      disableBtn: 'Disable',
      enableBtn: 'Enable',
      deleteBtn: 'Delete',
      deleteConfirmTitle: 'Confirm Account Deletion',
      deleteConfirmBody: 'This will disable and remove the carrier account while preserving historical logs.',
      capabilitiesTitle: 'Supported Carrier Capabilities',
      maxWeightLabel: 'Max Weight (kg)',
      credentialsNote: 'Credentials are encrypted with AES-256-GCM and never displayed after saving.',
    },
    ratesPage: {
      title: 'Shipping Rates & Comparison Engine',
      subtitle: 'Calculate server-verified carrier quotes and compare total cost, ETA, and VAT breakdown.',
      originCityLabel: 'Origin City',
      destCityLabel: 'Destination City',
      weightLabel: 'Actual Weight (kg)',
      dimensionsLabel: 'Dimensions cm (L × W × H)',
      codAmountLabel: 'COD Amount (SAR)',
      calculateBtn: 'Calculate & Compare Rates',
      cheapestBadge: 'Cheapest',
      fastestBadge: 'Fastest',
      balancedBadge: 'Best Balanced',
      basePriceLabel: 'Base',
      additionalLabel: 'Extras',
      vatLabel: 'VAT',
      totalLabel: 'Total',
      etaLabel: 'Estimated Delivery',
      sourceLabel: 'Source',
      expiresLabel: 'Expires',
      breakdownTitle: 'Quote Cost Breakdown',
      zonesTab: 'Shipping Zones',
      compareTab: 'Rate Comparison',
      demoDisclaimer: 'Quotes from Demo Carriers (DEMO_SIMULATED) are simulated estimates, not live commercial carrier tariffs.',
    },
    shipmentsPage: {
      title: 'Shipments & Labels',
      subtitle: 'Manage shipment lifecycle, carrier booking, and shipping label generation.',
      createBtn: 'Create Shipment',
      searchPlaceholder: 'Search tracking number, reference, or order...',
      allStatuses: 'All Statuses',
      trackingNumber: 'Tracking #',
      orderNumber: 'Order #',
      carrier: 'Carrier',
      status: 'Status',
      labelStatus: 'Label',
      totalPrice: 'Total Price',
      actions: 'Actions',
      viewBtn: 'View',
      noShipments: 'No shipments found.',
      demoBadge: 'DEMO',
      customerAddress: 'Customer Address',
      syncOrdersBtn: 'Sync Orders',
      pageSizeLabel: 'Rows',
      statusLabels: {
        DRAFT: 'Draft',
        PENDING_BOOKING: 'Pending Booking',
        BOOKING: 'Booking',
        BOOKED: 'Booked',
        BOOKING_UNKNOWN: 'Booking Unknown',
        LABEL_PENDING: 'Label Pending',
        LABEL_READY: 'Label Ready',
        FAILED: 'Failed',
        CANCEL_PENDING: 'Cancel Pending',
        CANCELLED: 'Cancelled',
        PICKED_UP: 'Picked Up',
        IN_TRANSIT: 'In Transit',
        OUT_FOR_DELIVERY: 'Out for Delivery',
        DELIVERY_FAILED: 'Delivery Failed',
        DELIVERED: 'Delivered',
        RETURNED: 'Returned',
      },
      newTitle: 'Create New Shipment',
      newSubtitle: 'Select an order and calculate server-verified quotes to create a shipment.',
      selectOrder: 'Order',
      selectOrderPlaceholder: 'Select an order...',
      pickupAddressSection: 'Pickup Address (Sender)',
      deliveryAddressSection: 'Delivery Address (Recipient)',
      nameLabel: 'Name',
      phoneLabel: 'Phone',
      countryLabel: 'Country',
      cityLabel: 'City',
      streetLabel: 'Street Address',
      calculateQuotesBtn: 'Calculate Quotes',
      calculatingQuotes: 'Calculating...',
      selectQuoteLabel: 'Select Quote',
      submitCreateBtn: 'Create Shipment',
      creatingBtn: 'Creating...',
      backToList: 'Back to Shipments',
      detailsTitle: 'Shipment Details',
      bookShipmentBtn: 'Book with Carrier',
      bookingShipment: 'Booking...',
      generateLabelBtn: 'Generate Label (PDF)',
      generatingLabel: 'Generating Label...',
      downloadLabelBtn: 'Download Label',
      downloadingLabel: 'Downloading...',
      cancelShipmentBtn: 'Cancel Shipment',
      cancellingShipment: 'Cancelling...',
      cancelReasonLabel: 'Cancellation Reason',
      confirmCancelBtn: 'Confirm Cancellation',
      closeBtn: 'Close',
      statusHistoryTitle: 'Status History',
      operationsTitle: 'Carrier Operations Log',
      financialSummaryTitle: 'Financial Summary',
      addressesTitle: 'Pickup & Delivery Addresses',
      itemsTitle: 'Shipment Items',
      bookingUnknownWarning: 'Carrier booking outcome is unknown (BOOKING_UNKNOWN). Do not blindly retry before verification.',
      demoLabelNotice: 'Notice: This is a simulated DEMO shipping label and is not valid for real physical transit.',
    },
    trackingSection: {
      title: 'Shipment Tracking & Events',
      syncBtn: 'Sync Tracking',
      syncingBtn: 'Syncing...',
      noEvents: 'No tracking events recorded yet.',
      lastSyncLabel: 'Last Sync',
      syncStatusLabel: 'Sync Status',
      demoSourceBadge: 'DEMO Tracking',
      realSourceBadge: 'LIVE',
    },
    returnsPage: {
      title: 'Returns Management (RMA)',
      subtitle: 'Create, review, inspect, and issue shipping labels for return requests.',
      createBtn: 'New Return Request',
      searchPlaceholder: 'Search return number, reason, or tracking...',
      allStatuses: 'All Statuses',
      returnNumber: 'Return #',
      reasonLabel: 'Reason',
      statusLabel: 'Status',
      trackingLabel: 'Return Tracking #',
      requestedAtLabel: 'Requested At',
      actions: 'Actions',
      viewBtn: 'View',
      noReturns: 'No return requests found.',
      demoBadge: 'DEMO',
      newTitle: 'Create Return Request',
      newSubtitle: 'Select an eligible shipment and quantities within shipped limits.',
      selectShipment: 'Original Shipment',
      selectShipmentPlaceholder: 'Select a shipment...',
      customerNotesLabel: 'Customer Notes',
      itemsToReturnTitle: 'Items & Quantities',
      quantityLabel: 'Return Qty',
      conditionLabel: 'Condition (optional)',
      submitCreateBtn: 'Submit Return Request',
      creatingBtn: 'Submitting...',
      backToList: 'Back to Returns',
      detailsTitle: 'Return Request Details',
      approveBtn: 'Approve',
      rejectBtn: 'Reject',
      cancelBtn: 'Cancel',
      receiveBtn: 'Mark Received',
      inspectBtn: 'Record Inspection',
      completeBtn: 'Complete Return',
      generateLabelBtn: 'Generate Return Label (PDF)',
      downloadLabelBtn: 'Download Return Label',
      inspectionNotesLabel: 'Inspection Notes',
      timelineTitle: 'Return Status Timeline',
      closeBtn: 'Close',
      confirmBtn: 'Confirm',
    },
    financePage: {
      title: 'Finance, Wallet & Settlements',
      subtitle: 'Track ledger-backed balances, COD collections, and settlement statements.',
      availableBalance: 'Available Balance',
      pendingCodBalance: 'Pending COD',
      reservedBalance: 'Reserved for Settlement',
      transactionsTab: 'Transactions',
      codTab: 'COD Collections',
      settlementsTab: 'Settlements',
      amountLabel: 'Amount',
      directionLabel: 'Direction',
      balanceAfterLabel: 'Balance After',
      descriptionLabel: 'Description',
      dateLabel: 'Date',
      codExpected: 'Expected',
      codCollected: 'Collected',
      codRemitted: 'Remitted',
      statusLabel: 'Status',
      settlementNumber: 'Settlement #',
      netPayout: 'Net Payout',
      downloadStatement: 'Download Statement',
      noData: 'No financial records found.',
    },
    adminFinancePage: {
      title: 'Platform Financial Control',
      subtitle: 'Merchant wallets, settlement approvals, and double-entry reconciliation.',
      walletsTab: 'Merchant Wallets',
      settlementsTab: 'Settlements',
      reconciliationTab: 'Reconciliation',
      merchantLabel: 'Merchant',
      discrepanciesCount: 'Discrepancies Found',
      approveBtn: 'Approve',
      payBtn: 'Mark Paid',
      paymentRefLabel: 'Bank Payment Reference',
      runReconciliationBtn: 'Run Reconciliation',
      noDiscrepancies: 'No ledger or balance discrepancies detected.',
    },
    subscriptionsPage: {
      title: 'Subscriptions, Plans & Invoices',
      subtitle: 'Manage your active plan, usage entitlements, and billing invoices.',
      plansTab: 'Available Plans',
      currentTab: 'Current Subscription',
      invoicesTab: 'Invoices & Payments',
      subscribeBtn: 'Subscribe',
      switchPlanBtn: 'Switch Plan',
      cancelBtn: 'Cancel Subscription',
      statusLabel: 'Status',
      billingCycleLabel: 'Billing Cycle',
      periodEndLabel: 'Period Ends',
      invoiceNumber: 'Invoice #',
      amountLabel: 'Amount',
      noData: 'No subscription or invoice records found.',
    },
    notificationsPage: {
      title: 'Notification Center & Preferences',
      subtitle: 'Review subscription, invoice, and shipment alerts and configure channels.',
      inboxTab: 'Notifications',
      preferencesTab: 'Preferences',
      unreadLabel: 'Unread',
      markAllReadBtn: 'Mark All Read',
      markReadBtn: 'Mark Read',
      inAppLabel: 'In-App',
      emailLabel: 'Email',
      saveBtn: 'Save',
      noNotifications: 'No notifications yet.',
    },
    adminSubscriptionsPage: {
      title: 'Platform Plans & Subscriptions',
      subtitle: 'Create and version plans, manage merchant subscriptions, and record manual payments.',
      plansTab: 'Plans',
      subscriptionsTab: 'Merchant Subscriptions',
      invoicesTab: 'Invoices',
      createPlanBtn: 'Create Plan',
      recordPaymentBtn: 'Record Manual Payment',
      paymentRefLabel: 'Payment Reference',
      activateBtn: 'Activate',
      suspendBtn: 'Suspend',
    },
    analyticsReportsPage: {
      title: 'Analytics & Reports',
      subtitle: 'Real-time operational KPIs across orders, shipments, COD, wallet, and exports',
      presetLabel: 'Date Range',
      customFrom: 'From',
      customTo: 'To',
      applyBtn: 'Apply',
      emptyState: 'No records found for the selected date range',
      errorState: 'Failed to load analytics data. Please try again.',
      loadingState: 'Loading analytics...',
      kpis: {
        totalOrders: 'Total Orders',
        totalShipments: 'Total Shipments',
        deliveryRate: 'Delivery Rate',
        shippingCost: 'Shipping Cost',
        codCollected: 'COD Collected',
        walletAvailable: 'Available Balance',
        returnsTotal: 'Returns',
      },
      charts: {
        ordersTrend: 'Orders Trend',
        carrierCostComparison: 'Shipping Cost by Carrier',
        shipmentDistribution: 'Shipment Status Distribution',
      },
      reportsSectionTitle: 'Reports & Export Engine',
      reportTypeLabel: 'Report Type',
      exportCsv: 'Export CSV',
      exportXlsx: 'Export XLSX',
      exportPdf: 'Export PDF',
      exportsTitle: 'Export Jobs History',
      downloadBtn: 'Download',
    },
    adminAnalyticsPage: {
      title: 'Platform Admin Analytics',
      subtitle: 'Centralized view of merchants, shipping operations, subscription revenue, and health',
      merchantsTotal: 'Total Merchants',
      activeSubs: 'Active Subscriptions',
      collectedRevenue: 'Collected Subscription Revenue',
      pendingInvoices: 'Open Invoices (Uncollected)',
      totalShipments: 'Total Shipments',
      operationalHealth: 'Operational Health',
      exportPlatformReport: 'Export Platform Report',
    },
    hero: {
      badge: 'Saudi Shipping Aggregation Platform',
      title: 'Centralized Carrier Aggregation & Logistics Operations for Saudi Commerce',
      subtitle:
        'Shahnati unifies rate comparison, shipping label issuance, shipment tracking, and double-entry COD financial settlements in one precision-engineered platform.',
      primaryCta: 'Get Started Free',
      secondaryCta: 'Sign In',
      dashboardCta: 'Open Dashboard',
      designSystemCta: 'Explore Features',
    },
    pillars: {
      heading: 'Core Engineering Pillars',
      items: [
        {
          title: 'Strict Multi-Tenant Isolation',
          description: 'Server-enforced isolation for every merchant’s orders, shipments, wallets, and private labels.',
        },
        {
          title: 'Unified Carrier Integration Engine',
          description: 'Standardized CarrierAdapter contract for multi-carrier rates, labels, and tracking events.',
        },
        {
          title: 'Double-Entry SAR Financial Ledger',
          description: 'Atomic ledger postings separating merchant liabilities from platform revenue and carrier payables.',
        },
      ],
    },
    statusPanel: {
      title: 'Live Infrastructure Health',
      checking: 'Checking API connectivity...',
      unreachable: 'Unable to reach backend API',
      apiLabel: 'API Service',
      dbLabel: 'Database (PostgreSQL)',
      redisLabel: 'Queues (Redis / BullMQ)',
      storageLabel: 'Label Storage (Supabase)',
      timezoneLabel: 'Default Timezone',
      currencyLabel: 'Default Currency',
      statusMap: {
        ok: 'Operational',
        degraded: 'Degraded',
        up: 'Connected',
        down: 'Disconnected',
        not_configured: 'Not Configured',
      },
    },
    dashboard: {
      title: 'Merchant Dashboard',
      subtitle: 'Unified overview of shipments, orders, COD, and financial wallet.',
      staffTitle: 'Staff Workspace',
      staffSubtitle: 'Daily shipping and order operations permitted by your role.',
      quickActionsTitle: 'Quick Actions',
      recentShipmentsTitle: 'Recent Shipments',
      recentOrdersTitle: 'Recent Orders',
      forbiddenTitle: 'Access Denied (403)',
      forbiddenDescription: 'You do not have permission to view this page or perform this action.',
      roleBadges: {
        SUPER_ADMIN: 'Super Admin',
        ADMIN: 'Platform Admin',
        MERCHANT: 'Merchant Owner',
        MERCHANT_STAFF: 'Store Staff',
      },
      emptyTitle: 'Workspace Ready for Your Operations',
      emptyDescription:
        'Connect your store and start comparing carrier rates, issuing shipping labels, tracking deliveries, and managing COD settlements from one place.',
      emptyAction: 'Create Shipment',
      emptySecondaryAction: 'Connect Store',
      futureModuleTitle: 'Module Ready for Operations',
      futureModuleDescription:
        'Manage this section directly using the workspace tools in your dashboard.',
      structureNote: 'Active operational module.',
    },
    notFound: {
      code: '404',
      title: 'Page Not Found',
      description: 'The requested route does not exist in Shahnati. Check the URL or return to the dashboard.',
      action: 'Return to Dashboard',
    },
    designSystem: {
      title: 'SHAHNATI Design System',
      subtitle: 'Reusable UI primitives, form controls, tables, and interactive states in Arabic RTL and English LTR.',
      tabs: {
        controls: 'Buttons & Forms',
        feedback: 'Alerts & Modals',
        data: 'Tables & Empty States',
      },
      sampleTable: {
        colRef: 'Structural Ref',
        colType: 'Component Type',
        colStatus: 'Readiness',
        emptyText: 'Table primitive ready for real data binding',
      },
      sampleModal: {
        trigger: 'Open Dialog Modal',
        title: 'Interactive Dialog Preview',
        body: 'Supports Escape key dismissal, accessible ARIA attributes, and automatic RTL/LTR alignment.',
      },
      sampleToast: {
        trigger: 'Trigger Toast Notification',
        title: 'Notification Verified',
        description: 'Toast notifications adapt cleanly to both Arabic RTL and English LTR layouts.',
      },
    },
    footer: {
      copyright: '© Shahnati — Enterprise Shipping Aggregation',
      phaseNote: 'All rights reserved • Saudi Arabia',
    },
    landing: {
      nav: {
        home: 'Home',
        solutions: 'Solutions',
        calculator: 'Rate Calculator',
        about: 'Our Story',
        track: 'Track Shipment',
        features: 'Features',
        howItWorks: 'How It Works',
        getStarted: 'Create Account',
      },
      hero: {
        badge: 'Built for Saudi E-Commerce & Logistics Teams',
        title: 'Manage Every Shipping Carrier & Waybill from One Unified Platform',
        subtitle:
          'Compare live carrier rates, issue printable PDF labels in seconds, track deliveries in real time, and reconcile Cash-on-Delivery (COD) settlements in SAR with complete clarity.',
        primaryCta: 'Create Merchant Account',
        secondaryCta: 'Sign In',
        highlights: [
          'Instant rate comparison',
          'Print-ready PDF labels',
          'COD & wallet reconciliation',
          'Operational & cost reports',
        ],
      },
      features: {
        eyebrow: 'Platform Capabilities',
        heading: 'Everything You Need to Run Shipping Operations at Scale',
        subheading:
          'From order import to final financial settlement, Shahnati brings logistics execution and accounting precision into one fast workspace.',
        items: [
          {
            title: 'Multi-Carrier Rate Comparison',
            description:
              'Fetch live shipping quotes across connected carriers and choose the best option by price and delivery speed.',
          },
          {
            title: 'Instant PDF Label Issuance',
            description:
              'Generate shipping waybills instantly and store them securely for anytime printing and re-download.',
          },
          {
            title: 'Live Tracking & Returns',
            description:
              'Monitor shipment milestones in real time and handle return requests and return shipping costs seamlessly.',
          },
          {
            title: 'Double-Entry SAR Wallet',
            description:
              'Accurate SAR accounting that separates merchant balances, COD collections, carrier payables, and fees.',
          },
          {
            title: 'Multi-Store & Order Management',
            description:
              'Operate multiple storefronts inside an isolated merchant workspace and prepare orders for dispatch in seconds.',
          },
          {
            title: 'Analytics & Reports',
            description:
              'Track delivery success rates, carrier performance, shipping spend, and margins with actionable reports.',
          },
        ],
      },
      workflow: {
        eyebrow: 'How It Works',
        heading: 'Start Shipping in Three Simple Steps',
        subheading: 'Go from merchant onboarding to your first issued waybill in minutes.',
        steps: [
          {
            step: '01',
            title: 'Create Your Account & Store',
            description: 'Register your business, configure pickup details, and set up your isolated merchant workspace.',
          },
          {
            step: '02',
            title: 'Compare Rates & Select Carrier',
            description: 'Enter shipment details or import an order to compare live carrier rates and delivery SLAs.',
          },
          {
            step: '03',
            title: 'Issue Label & Track Delivery',
            description: 'Print the PDF waybill and follow delivery status and COD settlement directly from your dashboard.',
          },
          {
            step: '04',
            title: 'Add Your Team Members',
            description: 'Invite staff members with granular role-based permissions to manage orders and shipments.',
          },
          {
            step: '05',
            title: 'Get Your Financial Reports',
            description: 'Review delivery performance, shipping spend, and SAR COD settlements in real time.',
          },
        ],
      },
      ctaBanner: {
        heading: 'Ready to Streamline Your Store’s Shipping?',
        subtitle: 'Create your account today and manage carriers, labels, tracking, and settlements in one place.',
        primaryCta: 'Get Started Now',
        secondaryCta: 'Go to Dashboard',
      },
      trust: {
        heading: 'Enterprise-Grade Reliability & Security',
        items: [
          { label: 'No Credit Card Required', description: 'Create your merchant workspace and start in minutes.' },
          { label: 'Fully Encrypted & Isolated', description: 'Strict multi-tenant isolation for orders and wallets.' },
          { label: 'Dedicated Support', description: 'Local support team to assist with onboarding and operations.' },
        ],
      },
      carriers: {
        eyebrow: 'Carrier Network',
        heading: 'Certified Shipping Partners',
        loadingText: 'Loading shipping carriers...',
        errorText: 'Unable to load carriers at the moment.',
      },
      faq: {
        eyebrow: 'FAQ',
        heading: 'Frequently Asked Questions',
        items: [
          {
            question: 'How are shipping rates calculated?',
            answer: 'Rates are quoted live from connected carriers based on weight, dimensions, origin, and destination, including VAT.',
          },
          {
            question: 'Does Shahnati support Cash on Delivery (COD)?',
            answer: 'Yes, COD collections and settlements are tracked in your SAR wallet with double-entry accounting.',
          },
          {
            question: 'How many stores can I connect?',
            answer: 'You can manage multiple storefronts within your merchant workspace depending on your subscription plan.',
          },
          {
            question: 'Can I add staff with restricted permissions?',
            answer: 'Yes, invite team members as MERCHANT_STAFF to handle shipments and orders without access to finance or settings.',
          },
          {
            question: 'How is my store data secured?',
            answer: 'We enforce strict server-side tenant isolation, encrypted sessions, and comprehensive audit logging.',
          },
        ],
      },
    },
  },
};

export function getDirection(locale: SupportedLocale): 'rtl' | 'ltr' {
  return locale === 'ar' ? 'rtl' : 'ltr';
}
