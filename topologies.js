window.NetSim = window.NetSim || {};

window.NetSim.Topologies = {
  /**
   * Builds graph { nodes, links, zones, meta } for a given topology and node count
   */
  build(type, count = 5, options = {}) {
    const cx = 410;
    const cy = 245;
    const treeSecondaryType = options.treeSecondaryType || "active"; // 'active' | 'passive'

    switch (type) {
      case "mesh":
        return this._buildMesh(count, cx, cy);
      case "star":
        return this._buildStar(count, cx, cy);
      case "tree":
        return this._buildTree(Math.max(4, count), cx, cy, treeSecondaryType);
      case "bus":
        return this._buildBus(count, cx, cy);
      case "ring":
        return this._buildRing(count, cx, cy);
      case "hybrid":
        return this._buildHybrid(cx, cy);
      default:
        return this._buildMesh(count, cx, cy);
    }
  },

  _makeHost(id, label, x, y, subnet = "192.168.1", hostNum = 10, macNum = 10) {
    return {
      id,
      label,
      kind: "host",
      x,
      y,
      ip: `${subnet}.${hostNum}`,
      mac: `AA:BB:00:00:00:${macNum.toString(16).padStart(2, "0").toUpperCase()}`,
      shortMac: `MAC:${macNum}`,
      fault: false,
      repeater: false
    };
  },

  _buildMesh(n, cx, cy) {
    const nodes = [];
    const links = [];
    const r = 175;
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      const letter = String.fromCharCode(65 + i);
      nodes.push(
        this._makeHost(
          `N${i}`,
          `PC-${letter}`,
          cx + r * Math.cos(angle),
          cy + r * Math.sin(angle),
          "192.168.1",
          10 + i,
          10 + i
        )
      );
    }
    let idx = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        links.push({
          id: `L-${i}-${j}`,
          from: nodes[i].id,
          to: nodes[j].id,
          kind: "p2p",
          fault: false,
          idx: idx++
        });
      }
    }
    return { type: "mesh", nodes, links, zones: [] };
  },

  _buildStar(n, cx, cy) {
    const nodes = [
      {
        id: "HUB",
        label: "Central Hub",
        kind: "hub",
        hubMode: "active",
        x: cx,
        y: cy,
        ip: "—",
        mac: "CTRL:01",
        shortMac: "HUB",
        fault: false,
        repeater: true
      }
    ];
    const links = [];
    const r = 175;
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      const letter = String.fromCharCode(65 + i);
      const node = this._makeHost(
        `N${i}`,
        `PC-${letter}`,
        cx + r * Math.cos(angle),
        cy + r * Math.sin(angle),
        "192.168.1",
        10 + i,
        10 + i
      );
      nodes.push(node);
      links.push({
        id: `L-HUB-${i}`,
        from: "HUB",
        to: node.id,
        kind: "p2p",
        fault: false
      });
    }
    return { type: "star", nodes, links, zones: [] };
  },

  _buildTree(n, cx, cy, secondaryType) {
    const nodes = [
      {
        id: "CHUB",
        label: "Central Active Hub",
        kind: "hub",
        hubMode: "active",
        x: cx,
        y: 72,
        ip: "—",
        mac: "CORE-HUB",
        shortMac: "Active Hub",
        fault: false,
        repeater: true
      },
      {
        id: "SHUB1",
        label: secondaryType === "active" ? "Sec. Hub 1 (Active)" : "Sec. Hub 1 (Passive)",
        kind: "hub",
        hubMode: secondaryType,
        x: cx - 205,
        y: 205,
        ip: "—",
        mac: "SEC-1",
        shortMac: secondaryType === "active" ? "Active" : "Passive",
        fault: false,
        repeater: secondaryType === "active"
      },
      {
        id: "SHUB2",
        label: secondaryType === "active" ? "Sec. Hub 2 (Active)" : "Sec. Hub 2 (Passive)",
        kind: "hub",
        hubMode: secondaryType,
        x: cx + 205,
        y: 205,
        ip: "—",
        mac: "SEC-2",
        shortMac: secondaryType === "active" ? "Active" : "Passive",
        fault: false,
        repeater: secondaryType === "active"
      }
    ];

    const links = [
      { id: "L-C-S1", from: "CHUB", to: "SHUB1", kind: "p2p", fault: false },
      { id: "L-C-S2", from: "CHUB", to: "SHUB2", kind: "p2p", fault: false }
    ];

    const leftCount = Math.ceil(n / 2);
    const rightCount = n - leftCount;

    const placeGroup = (count, hubId, hubX, startIndex) => {
      const spread = Math.min(280, count * 85);
      for (let i = 0; i < count; i++) {
        const globalIdx = startIndex + i;
        const letter = String.fromCharCode(65 + globalIdx);
        const offset = count === 1 ? 0 : -spread / 2 + (spread * i) / (count - 1);
        const node = this._makeHost(
          `N${globalIdx}`,
          `PC-${letter}`,
          hubX + offset,
          385,
          "192.168.1",
          10 + globalIdx,
          10 + globalIdx
        );
        node.branch = hubId;
        nodes.push(node);
        links.push({
          id: `L-${hubId}-${globalIdx}`,
          from: hubId,
          to: node.id,
          kind: "p2p",
          fault: false
        });
      }
    };

    placeGroup(leftCount, "SHUB1", cx - 205, 0);
    placeGroup(rightCount, "SHUB2", cx + 205, leftCount);

    return { type: "tree", nodes, links, zones: [] };
  },

  _buildBus(n, cx, cy) {
    const nodes = [];
    const links = [];
    const startX = 110;
    const endX = 710;
    const span = endX - startX;

    // Left & Right Terminators
    nodes.push({
      id: "TERM-L",
      label: "Terminator",
      kind: "terminator",
      x: 62,
      y: cy,
      fault: false,
      shortMac: "50Ω"
    });

    const taps = [];
    for (let i = 0; i < n; i++) {
      const tx = startX + (n === 1 ? span / 2 : (span * i) / (n - 1));
      const isTop = i % 2 === 0;
      const tapId = `TAP-${i}`;
      const tap = {
        id: tapId,
        label: `Tap ${i + 1}`,
        kind: "tap",
        x: tx,
        y: cy,
        fault: false
      };
      taps.push(tap);
      nodes.push(tap);

      const letter = String.fromCharCode(65 + i);
      const pc = this._makeHost(
        `N${i}`,
        `PC-${letter}`,
        tx,
        isTop ? cy - 135 : cy + 135,
        "192.168.1",
        10 + i,
        10 + i
      );
      nodes.push(pc);

      links.push({
        id: `DROP-${i}`,
        from: tapId,
        to: pc.id,
        kind: "drop",
        fault: false
      });
    }

    nodes.push({
      id: "TERM-R",
      label: "Terminator",
      kind: "terminator",
      x: 758,
      y: cy,
      fault: false,
      shortMac: "50Ω"
    });

    // Backbone segments
    const chain = ["TERM-L", ...taps.map((t) => t.id), "TERM-R"];
    for (let i = 0; i < chain.length - 1; i++) {
      links.push({
        id: `BB-${i}`,
        from: chain[i],
        to: chain[i + 1],
        kind: "backbone",
        fault: false
      });
    }

    return { type: "bus", nodes, links, zones: [] };
  },

  _buildRing(n, cx, cy) {
    const nodes = [];
    const links = [];
    const r = 172;
    for (let i = 0; i < n; i++) {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      const letter = String.fromCharCode(65 + i);
      const node = this._makeHost(
        `N${i}`,
        `PC-${letter}`,
        cx + r * Math.cos(angle),
        cy + r * Math.sin(angle),
        "192.168.1",
        10 + i,
        10 + i
      );
      node.repeater = true;
      nodes.push(node);
    }

    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      links.push({
        id: `L-RING-${i}`,
        from: nodes[i].id,
        to: nodes[next].id,
        kind: "ring",
        directed: true,
        fault: false
      });
    }

    return { type: "ring", nodes, links, zones: [] };
  },

  _buildHybrid(cx, cy) {
    // Matches Lecture 3 Figure 6 + Lecture 4/5/6 Router across 3 sub-networks
    const zones = [
      { id: "Z-STAR", label: "Star LAN (192.168.1.0)", x: 25, y: 28, w: 235, h: 195, color: "rgba(56,189,248,0.08)" },
      { id: "Z-BUS", label: "Bus LAN (192.168.2.0)", x: 525, y: 28, w: 270, h: 205, color: "rgba(167,139,250,0.08)" },
      { id: "Z-RING", label: "Ring LAN (192.168.3.0)", x: 225, y: 278, w: 370, h: 205, color: "rgba(52,211,153,0.08)" }
    ];

    const nodes = [
      // Central L3 Router
      {
        id: "R1",
        label: "Core Router",
        kind: "router",
        x: cx,
        y: 165,
        ip: "Gateway",
        mac: "RTR-MAC",
        shortMac: "Router L3",
        fault: false,
        repeater: true
      },
      // Star LAN (192.168.1.x)
      {
        id: "SW1",
        label: "Switch (L2)",
        kind: "switch",
        x: 155,
        y: 125,
        ip: "—",
        mac: "SW-L2",
        shortMac: "Switch",
        fault: false
      },
      { ...this._makeHost("N0", "PC-A", 70, 78, "192.168.1", 10, 10), subnet: "star" },
      { ...this._makeHost("N1", "PC-B", 70, 175, "192.168.1", 11, 11), subnet: "star" },

      // Bus LAN (192.168.2.x)
      { id: "HTAP-0", label: "Tap", kind: "tap", x: 575, y: 125, fault: false },
      { id: "HTAP-1", label: "Tap", kind: "tap", x: 660, y: 125, fault: false },
      { id: "HTAP-2", label: "Tap", kind: "tap", x: 745, y: 125, fault: false },
      { id: "HTERM", label: "50Ω", kind: "terminator", x: 785, y: 125, fault: false, shortMac: "50Ω" },
      { ...this._makeHost("N2", "PC-C", 660, 62, "192.168.2", 20, 20), subnet: "bus" },
      { ...this._makeHost("N3", "PC-D", 745, 195, "192.168.2", 21, 21), subnet: "bus" },

      // Ring LAN (192.168.3.x)
      { ...this._makeHost("N4", "PC-E", 410, 310, "192.168.3", 30, 30), subnet: "ring", repeater: true },
      { ...this._makeHost("N5", "PC-F", 535, 395, "192.168.3", 31, 31), subnet: "ring", repeater: true },
      { ...this._makeHost("N6", "PC-G", 285, 395, "192.168.3", 32, 32), subnet: "ring", repeater: true }
    ];

    const links = [
      // Star
      { id: "HL-SW-R", from: "SW1", to: "R1", kind: "p2p", fault: false },
      { id: "HL-SW-A", from: "SW1", to: "N0", kind: "p2p", fault: false },
      { id: "HL-SW-B", from: "SW1", to: "N1", kind: "p2p", fault: false },
      // Bus
      { id: "HL-R-T0", from: "R1", to: "HTAP-0", kind: "p2p", fault: false },
      { id: "HL-BB-0", from: "HTAP-0", to: "HTAP-1", kind: "backbone", fault: false },
      { id: "HL-BB-1", from: "HTAP-1", to: "HTAP-2", kind: "backbone", fault: false },
      { id: "HL-BB-T", from: "HTAP-2", to: "HTERM", kind: "backbone", fault: false },
      { id: "HL-DR-C", from: "HTAP-1", to: "N2", kind: "drop", fault: false },
      { id: "HL-DR-D", from: "HTAP-2", to: "N3", kind: "drop", fault: false },
      // Ring
      { id: "HL-R-E", from: "R1", to: "N4", kind: "p2p", fault: false },
      { id: "HL-RG-1", from: "N4", to: "N5", kind: "ring", directed: true, fault: false },
      { id: "HL-RG-2", from: "N5", to: "N6", kind: "ring", directed: true, fault: false },
      { id: "HL-RG-3", from: "N6", to: "N4", kind: "ring", directed: true, fault: false }
    ];

    return { type: "hybrid", nodes, links, zones };
  },

  /**
   * Computes exact transmission plan / routes based on Lecture 3 topology rules & faults
   * Returns { ok, reason, errorType, steps: [{ from, to, linkId, signalAction, isRouterSwap, ... }], broadcastBranches?: [] }
   */
  computeRoute(graph, srcId, dstId, broadcast = false) {
    const nodeMap = Object.fromEntries(graph.nodes.map((n) => [n.id, n]));
    const src = nodeMap[srcId];
    const dst = nodeMap[dstId];
    if (!src || !dst) return { ok: false, reason: "الجهاز غير موجود" };
    if (src.fault) return { ok: false, reason: `الجهاز المرسل ${src.label} معطل (Disabled)!`, errorType: "node_fault" };
    if (!broadcast && dst.fault) return { ok: false, reason: `الجهاز المستقبل ${dst.label} معطل (Disabled)!`, errorType: "node_fault" };

    const findLink = (a, b, directed = false) =>
      graph.links.find((l) =>
        directed ? l.from === a && l.to === b : (l.from === a && l.to === b) || (l.from === b && l.to === a)
      );

    // 1. MESH
    if (graph.type === "mesh") {
      if (broadcast) {
        const branches = [];
        graph.nodes
          .filter((n) => n.kind === "host" && n.id !== srcId && !n.fault)
          .forEach((target) => {
            const direct = findLink(srcId, target.id);
            if (direct && !direct.fault) {
              branches.push([{ from: srcId, to: target.id, linkId: direct.id }]);
            }
          });
        if (!branches.length) return { ok: false, reason: "جميع الروابط من المرسل مقطوعة!", errorType: "link_fault" };
        return { ok: true, mode: "broadcast", branches, note: "Mesh Broadcast عبر الروابط المخصصة السليمة" };
      }

      const direct = findLink(srcId, dstId);
      if (direct && !direct.fault) {
        return {
          ok: true,
          mode: "unicast",
          hops: [{ from: srcId, to: dstId, linkId: direct.id }],
          note: "رابط مخصص مباشر (Dedicated Point-to-Point Link)"
        };
      }

      // BFS fallback for Mesh robustness!
      const queue = [[srcId]];
      const visited = new Set([srcId]);
      while (queue.length) {
        const path = queue.shift();
        const curr = path[path.length - 1];
        if (curr === dstId) {
          const hops = [];
          for (let i = 0; i < path.length - 1; i++) {
            const l = findLink(path[i], path[i + 1]);
            hops.push({ from: path[i], to: path[i + 1], linkId: l.id });
          }
          return {
            ok: true,
            mode: "unicast",
            hops,
            rerouted: true,
            note: "الرابط المباشر مقطوع! أظهرت Mesh متانتها (Robustness) وتم تحويل المسار عبر عقدة وسيطة."
          };
        }
        for (const l of graph.links) {
          if (l.fault) continue;
          const nb = l.from === curr ? l.to : l.to === curr ? l.from : null;
          if (nb && !visited.has(nb) && !nodeMap[nb].fault) {
            visited.add(nb);
            queue.push([...path, nb]);
          }
        }
      }
      return { ok: false, reason: "تعذر الوصول: جميع المسارات الممكنة مقطوعة أو معطلة!", errorType: "link_fault" };
    }

    // 2. STAR
    if (graph.type === "star") {
      const hub = nodeMap["HUB"];
      if (hub.fault) {
        return {
          ok: false,
          reason: "عطل في المتحكم المركزي (Central Hub)! توقفت الشبكة النجمية بالكامل.",
          errorType: "hub_down"
        };
      }
      const l1 = findLink(srcId, "HUB");
      if (!l1 || l1.fault) {
        return { ok: false, reason: `الرابط بين ${src.label} و Central Hub مقطوع (معزول فقط).`, errorType: "link_fault" };
      }

      if (broadcast) {
        const branches = [];
        graph.nodes
          .filter((n) => n.kind === "host" && n.id !== srcId && !n.fault)
          .forEach((t) => {
            const l2 = findLink("HUB", t.id);
            if (l2 && !l2.fault) {
              branches.push([
                { from: srcId, to: "HUB", linkId: l1.id, signalAction: "boost" },
                { from: "HUB", to: t.id, linkId: l2.id }
              ]);
            }
          });
        if (!branches.length) return { ok: false, reason: "لا توجد روابط سليمة للمستقبلين من الـ Hub.", errorType: "link_fault" };
        return { ok: true, mode: "broadcast", branches, note: "يمر البث عبر المركز (Hub) ليوزعه على الأجهزة" };
      }

      const l2 = findLink("HUB", dstId);
      if (!l2 || l2.fault) {
        return { ok: false, reason: `الرابط بين Central Hub و ${dst.label} مقطوع!`, errorType: "link_fault" };
      }
      return {
        ok: true,
        mode: "unicast",
        hops: [
          { from: srcId, to: "HUB", linkId: l1.id, signalAction: "boost" },
          { from: "HUB", to: dstId, linkId: l2.id }
        ],
        note: "في Star لا يوجد اتصال مباشر؛ تمر البيانات عبر Central Hub."
      };
    }

    // 3. TREE
    if (graph.type === "tree") {
      const pathNodes = this._bfsPath(graph, srcId, dstId, nodeMap);
      if (!pathNodes) {
        const chub = nodeMap["CHUB"];
        if (chub.fault) {
          return { ok: false, reason: "الموزع المركزي (Central Active Hub) معطل! انقطعت الشبكة الشجرية.", errorType: "hub_down" };
        }
        return { ok: false, reason: "المسار الهرمي مقطوع (تحقق من الموزعات أو الكابلات).", errorType: "link_fault" };
      }
      const hops = [];
      for (let i = 0; i < pathNodes.length - 1; i++) {
        const u = pathNodes[i];
        const v = pathNodes[i + 1];
        const l = findLink(u, v);
        const targetNode = nodeMap[v];
        let signalAction = null;
        if (targetNode.kind === "hub") {
          signalAction = targetNode.hubMode === "active" ? "boost" : "passive";
        }
        hops.push({ from: u, to: v, linkId: l.id, signalAction });
      }
      return {
        ok: true,
        mode: "unicast",
        hops,
        note: "يمر المسار عبر الموزعات الثانوية والمركزي (Active Hub يجدد الإشارة، Passive يوازنها)."
      };
    }

    // 4. BUS
    if (graph.type === "bus") {
      // Lecture 3: ANY break in the backbone stops ALL transmission and creates signal reflection!
      const brokenBackbone = graph.links.find((l) => l.kind === "backbone" && l.fault);
      const srcTap = graph.links.find((l) => l.kind === "drop" && (l.from === srcId || l.to === srcId));
      const srcTapId = srcTap.from === srcId ? srcTap.to : srcTap.from;

      if (srcTap.fault) {
        return { ok: false, reason: `وصلة السقوط (Drop line) للجهاز ${src.label} مقطوعة!`, errorType: "link_fault" };
      }

      if (brokenBackbone) {
        return {
          ok: false,
          reason: "انقطاع في الكابل الرئيسي (Backbone)! توقف الإرسال في الشبكة كلها وارتدت الإشارة للخلف مسببة ضجيجاً (Signal Reflection).",
          errorType: "bus_reflection",
          reflectionAt: brokenBackbone,
          srcTapId,
          srcDropId: srcTap.id
        };
      }

      // Broadcast propagation along backbone from srcTapId in both directions!
      const dstTapLink = graph.links.find((l) => l.kind === "drop" && (l.from === dstId || l.to === dstId));
      if (!broadcast && (!dstTapLink || dstTapLink.fault)) {
        return { ok: false, reason: `وصلة السقوط (Drop line) للجهاز ${dst.label} مقطوعة!`, errorType: "link_fault" };
      }

      // Build BFS tree from srcTapId over intact backbone & drops
      const branches = this._buildBusWaveBranches(graph, srcId, srcTapId, srcTap.id, dstId, broadcast, nodeMap);
      return {
        ok: true,
        mode: "bus_wave",
        branches,
        note: "Multipoint Bus: تنتشر الإشارة بالاتجاهين على الكابل الرئيسي؛ تلتقطها جميع الـ Taps ويقبلها المستقبل المقصود فقط."
      };
    }

    // 5. RING
    if (graph.type === "ring") {
      // Lecture 3: ANY broken link or disabled station breaks the ENTIRE ring!
      const anyBrokenLink = graph.links.find((l) => l.fault);
      const anyFaultNode = graph.nodes.find((n) => n.fault);
      if (anyBrokenLink || anyFaultNode) {
        return {
          ok: false,
          reason: "كسر في الحلقة! تعطل جهاز أو كابل واحد يعطل الشبكة الحلقية بالكامل (One-way Ring Break).",
          errorType: "ring_break"
        };
      }

      const hops = [];
      let curr = srcId;
      let guard = 0;
      while (guard < graph.nodes.length + 1) {
        const outLink = graph.links.find((l) => l.from === curr);
        if (!outLink) break;
        const next = outLink.to;
        const isLast = next === dstId && !broadcast;
        hops.push({
          from: curr,
          to: next,
          linkId: outLink.id,
          signalAction: isLast ? null : "repeater"
        });
        curr = next;
        guard++;
        if (!broadcast && curr === dstId) break;
        if (broadcast && curr === srcId) break;
      }
      return {
        ok: true,
        mode: "unicast",
        hops,
        note: "تدفق أحادي الاتجاه (Unidirectional): يمر عبر كل جهاز حيث يقوم الـ Repeater بتجديد البتات وتمريرها."
      };
    }

    // 6. HYBRID
    if (graph.type === "hybrid") {
      // Check if Bus subnet backbone is broken when source/dest is on Bus
      const pathNodes = this._bfsPath(graph, srcId, dstId, nodeMap, true);
      if (!pathNodes) {
        return {
          ok: false,
          reason: "المسار داخل الشبكة الهجينة مقطوع (تحقق من الراوتر أو الشبكة الفرعية).",
          errorType: "link_fault"
        };
      }
      const hops = [];
      for (let i = 0; i < pathNodes.length - 1; i++) {
        const u = pathNodes[i];
        const v = pathNodes[i + 1];
        const l = findLink(u, v);
        const nextNode = nodeMap[v];
        hops.push({
          from: u,
          to: v,
          linkId: l.id,
          isRouterSwap: nextNode.kind === "router",
          isSwitch: nextNode.kind === "switch",
          signalAction: nextNode.repeater ? "repeater" : null
        });
      }
      return {
        ok: true,
        mode: "unicast",
        hops,
        note: "Hybrid: يعبر الحزم الموجه (Router L3) الذي يبدّل عناوين MAC لكل شبكة فرعية مع بقاء IP ثابتاً."
      };
    }

    return { ok: false, reason: "Unknown topology" };
  },

  _bfsPath(graph, startId, targetId, nodeMap, respectDirected = false) {
    const queue = [[startId]];
    const visited = new Set([startId]);
    while (queue.length) {
      const path = queue.shift();
      const curr = path[path.length - 1];
      if (curr === targetId) return path;

      for (const l of graph.links) {
        if (l.fault) continue;
        let nb = null;
        if (l.from === curr) nb = l.to;
        else if (! (respectDirected && l.directed) && l.to === curr) nb = l.from;

        if (nb && !visited.has(nb) && !nodeMap[nb].fault) {
          visited.add(nb);
          queue.push([...path, nb]);
        }
      }
    }
    return null;
  },

  _buildBusWaveBranches(graph, srcId, srcTapId, srcDropId, dstId, broadcast, nodeMap) {
    // First hop: src -> srcTapId
    const preHop = { from: srcId, to: srcTapId, linkId: srcDropId };
    const tapOrder = graph.nodes.filter((n) => n.kind === "tap").map((n) => n.id);
    const chain = ["TERM-L", ...tapOrder, "TERM-R"];
    const srcIdx = chain.indexOf(srcTapId);

    const findLink = (a, b) =>
      graph.links.find((l) => (l.from === a && l.to === b) || (l.from === b && l.to === a));

    const branches = [];

    // Leftward wave & Rightward wave along backbone
    const buildDir = (stepDir) => {
      const waveHops = [preHop];
      for (let i = srcIdx; i >= 0 && i < chain.length; i += stepDir) {
        const nextIdx = i + stepDir;
        if (nextIdx < 0 || nextIdx >= chain.length) break;
        const currId = chain[i];
        const nextId = chain[nextIdx];
        const bbLink = findLink(currId, nextId);
        if (!bbLink) break;
        waveHops.push({ from: currId, to: nextId, linkId: bbLink.id, signalAction: "attenuate" });

        // Check if nextId is a tap connected to a host
        if (nextId.startsWith("TAP-")) {
          const drop = graph.links.find((l) => l.kind === "drop" && (l.from === nextId || l.to === nextId));
          if (drop && !drop.fault) {
            const hostId = drop.from === nextId ? drop.to : drop.from;
            if (!nodeMap[hostId].fault) {
              const accepted = broadcast || hostId === dstId;
              // Spawn drop branch
              branches.push([
                ...waveHops,
                { from: nextId, to: hostId, linkId: drop.id, busAccept: accepted }
              ]);
            }
          }
        }
      }
      // Also reach terminator if no hosts in that direction
      if (waveHops.length > 1) {
        branches.push(waveHops);
      }
    };

    buildDir(-1);
    buildDir(1);
    return branches;
  }
};
