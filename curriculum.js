window.NetSim = window.NetSim || {};

window.NetSim.Curriculum = {
  TOPOLOGIES: {
    mesh: {
      id: "mesh",
      nameAr: "الشبكية (Mesh)",
      nameEn: "Mesh Topology",
      lineConfig: "Point-to-Point (مخصص لكل زوج)",
      relationship: "Peer-to-Peer (ند للند)",
      transmissionTech: "Point-to-Point",
      category: "WAN / Core Backbone",
      formulaLabel: (n) => `Links = n(n-1)/2 = ${(n * (n - 1)) / 2}`,
      summaryAr:
        "في الشبكة الشبكية (Mesh)، يمتلك كل جهاز رابطاً مخصصاً (Point-to-Point) مع كل جهاز آخر في الشبكة، مما يضمن حمل البيانات دون ازدحام مشترك.",
      summaryEn:
        "Every device has a dedicated point-to-point link to every other device. A fully connected mesh has n(n-1)/2 physical channels.",
      advantagesAr: [
        "استخدام الروابط المخصصة يلغي مشاكل ازدحام المرور المشترك.",
        "موثوقية عالية (Robust): تعطل رابط واحد لا يعطل النظام بالكامل.",
        "أمان وخصوصية عالية لأن الرسالة تسافر عبر خط مخصص للمستقبل فقط.",
        "سهولة اكتشاف وعزل الأعطال (Fault isolation)."
      ],
      disadvantagesAr: [
        "صعوبة التركيب وإعادة التهيئة لأن كل جهاز يرتبط بجميع الأجهزة.",
        "كثرة الأسلاك قد تفوق المساحة المتاحة.",
        "تكلفة الأجهزة والبطاقات والكابلات مرتفعة جداً."
      ],
      costLevel: "مرتفع جداً",
      faultTolerance: "عالية جداً"
    },

    star: {
      id: "star",
      nameAr: "النجمية (Star)",
      nameEn: "Star Topology",
      lineConfig: "Point-to-Point (إلى الموزع المركزي)",
      relationship: "Client-Server (خادم/متحكم مركزي)",
      transmissionTech: "Point-to-Point via Hub",
      category: "LAN (الأكثر شيوعاً)",
      formulaLabel: (n) => `Links = n = ${n} (عبر Hub مركزي)`,
      summaryAr:
        "يرتبط كل جهاز برابط مخصص مع متحكم مركزي (Hub/Switch) فقط. لا يسمح بتدفق البيانات مباشرة بين الأجهزة، بل تمر عبر المتحكم المركزي.",
      summaryEn:
        "Each device has a dedicated point-to-point link only to a central controller (Hub). Devices are not directly linked to each other.",
      advantagesAr: [
        "أقل تكلفة من الشبكية (Mesh).",
        "سهولة التركيب والتمديد وإضافة الأجهزة.",
        "موثوقية جزئية: تعطل رابط واحد يؤثر على جهازه فقط.",
        "سهولة اكتشاف الأعطال وعزلها عبر الموزع المركزي."
      ],
      disadvantagesAr: [
        "أي عطل في المتحكم المركزي (Central Hub) يسقط الشبكة بالكامل!",
        "تستهلك كابلات أكثر من الحلقية (Ring) والخطية (Bus)."
      ],
      costLevel: "متوسط",
      faultTolerance: "متوسطة (نقطة فشل مركزية)"
    },

    tree: {
      id: "tree",
      nameAr: "الشجرية (Tree)",
      nameEn: "Tree Topology",
      lineConfig: "Point-to-Point (هرمي متعدد المستويات)",
      relationship: "Client-Server / Hierarchical",
      transmissionTech: "Point-to-Point Hierarchical",
      category: "LAN / Campus Network",
      formulaLabel: (n) => `Links = ${n - 1} (Central Active Hub + Secondary)`,
      summaryAr:
        "امتداد للشبكة النجمية؛ يتصل الموزع المركزي النشط (Active Hub بمكرر إشارة Repeater) بموزعات ثانوية (Active أو Passive بمقاومات موازنة) تتصل بها الأجهزة.",
      summaryEn:
        "A variation of Star where a central active hub (with repeater) links secondary hubs (active or passive with resistors) connected to devices.",
      advantagesAr: [
        "يتيح ربط عدد أكبر من الأجهزة بموزع مركزي واحد.",
        "يزيد المسافة التي تقطعها الإشارة بفضل مكرر الإشارة (Active Hub Repeater).",
        "يسمح بعزل وتحديد أولوية الاتصالات بين الحواسيب المختلفة."
      ],
      disadvantagesAr: [
        "تعطل الموزع المركزي يعطل الشبكة بأكملها.",
        "تتطلب كابلات أكثر من الحلقية والخطية (مشابهة للنجمية)."
      ],
      costLevel: "متوسط إلى مرتفع",
      faultTolerance: "متوسطة (تعتمد على الموزعات)"
    },

    bus: {
      id: "bus",
      nameAr: "الخطية (Bus)",
      nameEn: "Bus Topology",
      lineConfig: "Multipoint / Multidrop (قناة مشتركة)",
      relationship: "Peer-to-Peer أو Client-Server",
      transmissionTech: "Broadcasting (بث مشترك)",
      category: "LAN (تقليدي)",
      formulaLabel: (n) => `1 Backbone + ${n} Drop Lines & Taps`,
      summaryAr:
        "تعتمد على نقطة متعددة (Multipoint): كابل رئيسي واحد (Backbone) يربط الأجهزة عبر وصلات فرعية (Drop lines) وموصلات (Taps). تضعف الإشارة بالحرارة كلما ابتعدت.",
      summaryEn:
        "Multipoint configuration using one long backbone cable with drop lines and taps. Signal attenuates as energy converts to heat; a break causes signal reflection.",
      advantagesAr: [
        "سهولة التركيب وتمديد الكابل الرئيسي في أقصر مسار.",
        "تستهلك كابلات أقل بكثير من Mesh و Star و Tree."
      ],
      disadvantagesAr: [
        "صعوبة إعادة التهيئة وعزل الأعطال.",
        "انقطاع الكابل الرئيسي يوقف الإرسال تماماً ويرتد الصوت/الإشارة للخلف مسبباً ضجيجاً (Signal Reflection) في الاتجاهين!",
        "إضافة أجهزة جديدة قد يتطلب تعديل أو استبدال الكابل الرئيسي، وهناك حد لعدد الـ Taps."
      ],
      costLevel: "منخفض",
      faultTolerance: "منخفضة جداً (قطع واحد يوقف الكل)"
    },

    ring: {
      id: "ring",
      nameAr: "الحلقية (Ring)",
      nameEn: "Ring Topology",
      lineConfig: "Point-to-Point (مع الجارين فقط)",
      relationship: "Peer-to-Peer (ند للند)",
      transmissionTech: "Point-to-Point Unidirectional",
      category: "LAN / MAN",
      formulaLabel: (n) => `Links = n = ${n} (باتجاه واحد + Repeater)`,
      summaryAr:
        "يتصل كل جهاز برابطين مخصصين مع جيرانه. تنتقل الإشارة باتجاه واحد (Unidirectional) من جهاز لآخر، ويحتوي كل جهاز على Repeater لتجديد البتات وتمريرها.",
      summaryEn:
        "Each device connects point-to-point to its two neighbors. Signal travels in one direction; each device has a repeater to regenerate bits.",
      advantagesAr: [
        "سهلة التركيب وإعادة التهيئة نسبياً.",
        "إضافة أو حذف جهاز يتطلب تعديل وصلتين فقط.",
        "تبسيط عملية عزل الأعطال (توقف الإشارة يحدد مكان العطل)."
      ],
      disadvantagesAr: [
        "انقطاع في الحلقة أو تعطل أي محطة يوقف الشبكة بأكملها.",
        "تدفق البيانات يكون باتجاه واحد فقط (One-way data flow)."
      ],
      costLevel: "منخفض إلى متوسط",
      faultTolerance: "منخفضة (كسر الحلقة يوقف الشبكة)"
    },

    hybrid: {
      id: "hybrid",
      nameAr: "الهجينة (Hybrid)",
      nameEn: "Hybrid Topology",
      lineConfig: "مزيج (Point-to-Point + Multipoint)",
      relationship: "Centralized + Distributed",
      transmissionTech: "Routed + Broadcast Subnets",
      category: "LANs / MAN / Enterprise WAN",
      formulaLabel: () => `Star Core + Bus LAN + Ring LAN (Router L3)`,
      summaryAr:
        "تجمع عدة طبولوجيات كشبكات فرعية مرتبطة معاً؛ مثلاً قسم يعمل بـ Bus وآخر بـ Ring وثالث بـ Star، وترتبط بمتحكم/موجه مركزي (Router) يغير عناوين MAC مع بقاء عنوان IP ثابتاً.",
      summaryEn:
        "Combines several sub-topologies (e.g., Bus + Ring + Star) connected via a central controller/router. Routers operate up to Layer 3 and swap MAC headers per link.",
      advantagesAr: [
        "مرونة عالية جداً لتناسب احتياجات أقسام مختلفة في المؤسسة.",
        "إمكانية التوسع وربط شبكات LAN متعددة في MAN أو WAN.",
        "عزل الأعطال داخل الشبكة الفرعية دون إسقاط بقية الأقسام."
      ],
      disadvantagesAr: [
        "تصميم معقد وتكلفة أعلى للأجهزة الوسطية (Routers / Switches).",
        "إدارة الشبكة تتطلب معرفة بتوجيه الشبكات والبروتوكولات."
      ],
      costLevel: "مرتفع",
      faultTolerance: "عالية داخل الأقسام"
    }
  },

  MEDIA: {
    fiber: {
      id: "fiber",
      name: "Fiber Optic (ألياف ضوئية)",
      speedMbps: 10000,
      speedLabel: "10 Gbps",
      signalType: "Optical (إشارات ضوئية)",
      attenuationPerHop: 2,
      baseTransitMs: 4
    },
    coax: {
      id: "coax",
      name: "Coaxial Cable (كابل محوري)",
      speedMbps: 100,
      speedLabel: "100 Mbps",
      signalType: "Electrical (إشارات كهربائية)",
      attenuationPerHop: 10,
      baseTransitMs: 14
    },
    twisted: {
      id: "twisted",
      name: "Twisted Pair (أزواج مجدولة)",
      speedMbps: 10,
      speedLabel: "10 Mbps",
      signalType: "Electrical (جهد كهربائي)",
      attenuationPerHop: 14,
      baseTransitMs: 26
    },
    wireless: {
      id: "wireless",
      name: "Radio / Laser Waves (لاسلكي)",
      speedMbps: 54,
      speedLabel: "54 Mbps",
      signalType: "Electromagnetic Waves (موجات)",
      attenuationPerHop: 18,
      baseTransitMs: 20
    }
  },

  APP_PROTOCOLS: {
    HTTP: { port: 80, desc: "Web Access (WWW)" },
    SMTP: { port: 25, desc: "Electronic Mail" },
    FTP: { port: 21, desc: "File Transfer" },
    DNS: { port: 53, desc: "Domain Name Resolution" },
    SSH: { port: 22, desc: "Secure Remote Shell" }
  },

  /**
   * Lecture 1 (1.1.3) Data Representation Encoder
   */
  encodeData(type, textValue, pixelGrid, imageDepth) {
    if (type === "text" || type === "numbers") {
      const clean =
        type === "numbers"
          ? (textValue.replace(/[^0-9]/g, "") || "2026")
          : (textValue || "Hello");
      const bitsArr = [];
      for (let i = 0; i < clean.length; i++) {
        const bin = clean.charCodeAt(i).toString(2).padStart(8, "0");
        bitsArr.push(bin);
      }
      return {
        label: type === "numbers" ? `Numbers ("${clean}")` : `Text ("${clean}")`,
        bits: bitsArr.join(" "),
        rawBits: bitsArr.join(""),
        bitCount: bitsArr.length * 8,
        timely: false
      };
    }

    if (type === "image") {
      const bitStr = pixelGrid
        .map((v) =>
          imageDepth === 1
            ? v > 0
              ? "1"
              : "0"
            : v.toString(2).padStart(2, "0")
        )
        .join("");
      const grouped = bitStr.match(/.{1,4}/g)?.join(" ") || bitStr;
      return {
        label: `Image 4×4 (${imageDepth}-bit/pixel)`,
        bits: grouped,
        rawBits: bitStr,
        bitCount: bitStr.length,
        timely: false
      };
    }

    if (type === "audio") {
      const sampleBits = "10110010 01101101 11001010 00110101";
      return {
        label: "Audio Stream (Continuous PCM Samples)",
        bits: sampleBits,
        rawBits: sampleBits.replace(/\s+/g, ""),
        bitCount: 32,
        timely: true
      };
    }

    // Video
    const frameBits = "11100101 01011010 10011100 11010011 01100110";
    return {
      label: "Video Frame (Real-time Broadcast)",
      bits: frameBits,
      rawBits: frameBits.replace(/\s+/g, ""),
      bitCount: 40,
      timely: true
    };
  },

  /**
   * Layers definitions for TCP/IP (5 layers) and OSI (7 layers) from Lectures 4, 5, 6
   */
  getLayersDefinition(model) {
    if (model === "osi") {
      return [
        { id: "L7", name: "7. Application Layer", pdu: "Data" },
        { id: "L6", name: "6. Presentation Layer", pdu: "Data (Encoded/Encrypted)" },
        { id: "L5", name: "5. Session Layer", pdu: "Data (Dialog Sync)" },
        { id: "L4", name: "4. Transport Layer", pdu: "Segment" },
        { id: "L3", name: "3. Network Layer", pdu: "Packet" },
        { id: "L2", name: "2. Data Link Layer", pdu: "Frame" },
        { id: "L1", name: "1. Physical Layer", pdu: "Bits" }
      ];
    }
    return [
      { id: "L5", name: "5. Application Layer", pdu: "Message" },
      { id: "L4", name: "4. Transport Layer", pdu: "Segment / User Datagram" },
      { id: "L3", name: "3. Network Layer", pdu: "Datagram (Packet)" },
      { id: "L2", name: "2. Data Link Layer", pdu: "Frame" },
      { id: "L1", name: "1. Physical Layer", pdu: "Bits" }
    ];
  }
};
