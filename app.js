(function () {
  const { Curriculum, Topologies, Engine } = window.NetSim;

  const state = {
    topoType: "mesh",
    nodeCount: 5,
    treeSecondaryType: "active",
    graph: null,
    senderId: "N0",
    receiverId: "N2",
    dataType: "text",
    imageDepth: 1,
    pixelGrid: [1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1],
    faultMode: false,
    lang: "ar",
    draggingNode: null,
    dragMoved: false
  };

  // DOM References
  const el = {
    topoTabs: document.getElementById("topoTabs"),
    selectSender: document.getElementById("selectSender"),
    selectReceiver: document.getElementById("selectReceiver"),
    dataTypeGroup: document.getElementById("dataTypeGroup"),
    textInputWrap: document.getElementById("textInputWrap"),
    inputMessage: document.getElementById("inputMessage"),
    imageEditorWrap: document.getElementById("imageEditorWrap"),
    selectImageDepth: document.getElementById("selectImageDepth"),
    pixelGrid: document.getElementById("pixelGrid"),
    pixelBitsSummary: document.getElementById("pixelBitsSummary"),
    liveBitsPreview: document.getElementById("liveBitsPreview"),
    selectDataFlow: document.getElementById("selectDataFlow"),
    selectMedium: document.getElementById("selectMedium"),
    selectAppProto: document.getElementById("selectAppProto"),
    selectModel: document.getElementById("selectModel"),
    selectTransport: document.getElementById("selectTransport"),
    chkInjectError: document.getElementById("chkInjectError"),
    chkEncrypt: document.getElementById("chkEncrypt"),
    btnSend: document.getElementById("btnSend"),
    btnSendDuplex: document.getElementById("btnSendDuplex"),
    chkStepMode: document.getElementById("chkStepMode"),
    btnNextStep: document.getElementById("btnNextStep"),
    rangeSpeed: document.getElementById("rangeSpeed"),

    topoBadge: document.getElementById("topoBadge"),
    formulaBadge: document.getElementById("formulaBadge"),
    nodeStepper: document.getElementById("nodeStepper"),
    nodeCountLabel: document.getElementById("nodeCountLabel"),
    btnNodeMinus: document.getElementById("btnNodeMinus"),
    btnNodePlus: document.getElementById("btnNodePlus"),
    btnTreeHubType: document.getElementById("btnTreeHubType"),
    treeHubTypeLabel: document.getElementById("treeHubTypeLabel"),
    btnFaultMode: document.getElementById("btnFaultMode"),
    btnRestoreAll: document.getElementById("btnRestoreAll"),
    stageAlert: document.getElementById("stageAlert"),
    canvasWrap: document.getElementById("canvasWrap"),

    networkSvg: document.getElementById("networkSvg"),
    gridLayer: document.getElementById("gridLayer"),
    zonesLayer: document.getElementById("zonesLayer"),
    linksLayer: document.getElementById("linksLayer"),
    effectsLayer: document.getElementById("effectsLayer"),
    nodesLayer: document.getElementById("nodesLayer"),
    packetsLayer: document.getElementById("packetsLayer"),

    signalCanvas: document.getElementById("signalCanvas"),
    signalStatusText: document.getElementById("signalStatusText"),
    signalStrengthBadge: document.getElementById("signalStrengthBadge"),

    phaseText: document.getElementById("phaseText"),
    componentsStrip: document.getElementById("componentsStrip"),
    stackContainer: document.getElementById("stackContainer"),
    hostLayersCount: document.getElementById("hostLayersCount"),
    devHostPill: document.getElementById("devHostPill"),
    devRouterPill: document.getElementById("devRouterPill"),
    devSwitchPill: document.getElementById("devSwitchPill"),
    devHubPill: document.getElementById("devHubPill"),

    metricTransit: document.getElementById("metricTransit"),
    metricResponse: document.getElementById("metricResponse"),
    metricReliability: document.getElementById("metricReliability"),
    metricSecurity: document.getElementById("metricSecurity"),
    critDelivery: document.getElementById("critDelivery"),
    critAccuracy: document.getElementById("critAccuracy"),
    critTimeliness: document.getElementById("critTimeliness"),
    eventLog: document.getElementById("eventLog"),
    btnClearLog: document.getElementById("btnClearLog"),
    topoGuideContent: document.getElementById("topoGuideContent"),

    btnCompare: document.getElementById("btnCompare"),
    btnTheme: document.getElementById("btnTheme"),
    compareModal: document.getElementById("compareModal"),
    modalBackdrop: document.getElementById("modalBackdrop"),
    btnCloseModal: document.getElementById("btnCloseModal"),
    compareTableWrap: document.getElementById("compareTableWrap"),
    btnLang: document.getElementById("btnLang")
  };

  // Simulation Engine
  const engine = new Engine({
    resetVisuals() {
      el.packetsLayer.innerHTML = "";
      el.effectsLayer.innerHTML = "";
      el.stageAlert.classList.add("hidden");
      document.querySelectorAll(".net-link.active").forEach((l) => l.classList.remove("active"));
      document.querySelectorAll(".layer-card").forEach((c) => c.classList.remove("active", "error"));
      document.querySelectorAll(".comp-chip").forEach((c) => c.classList.remove("lit"));
      document.querySelectorAll(".dev-pill").forEach((c) => c.classList.remove("lit"));
      el.signalStrengthBadge.textContent = "Signal: 100%";
      el.signalStatusText.textContent = "Transmitting...";
    },
    showAlert(msg, type = "err") {
      el.stageAlert.textContent = msg;
      el.stageAlert.className = `stage-alert ${type}`;
      el.stageAlert.classList.remove("hidden");
    },
    setPhase(text) {
      el.phaseText.textContent = text;
    },
    highlightComponents(ids) {
      el.componentsStrip.querySelectorAll(".comp-chip").forEach((chip) => {
        chip.classList.toggle("lit", ids.includes(chip.dataset.comp));
      });
    },
    highlightDevicePill(kind) {
      el.devHostPill.classList.toggle("lit", kind === "host");
      el.devRouterPill.classList.toggle("lit", kind === "router");
      el.devSwitchPill.classList.toggle("lit", kind === "switch");
      el.devHubPill.classList.toggle("lit", kind === "hub");
    },
    highlightStackLayer(layerId, detailText, mode) {
      const cards = el.stackContainer.querySelectorAll(".layer-card");
      cards.forEach((c) => {
        c.classList.remove("active");
        if (c.dataset.layer === layerId) {
          c.classList.add("active");
          if (mode === "error") c.classList.add("error");
          else c.classList.remove("error");
          const det = c.querySelector(".layer-detail");
          if (det) det.textContent = detailText;
        }
      });
    },
    highlightLink(linkId, active) {
      const line = el.linksLayer.querySelector(`[data-link-id="${linkId}"]`);
      if (line) line.classList.toggle("active", active);
    },
    flashRepeater(nodeId) {
      const g = el.nodesLayer.querySelector(`[data-node-id="${nodeId}"]`);
      if (!g) return;
      g.classList.add("repeater-flash");
      setTimeout(() => g.classList.remove("repeater-flash"), 480);
    },
    updateSignalBadge(strength) {
      el.signalStrengthBadge.textContent = `Signal: ${strength}%`;
    },
    setCriteria({ delivery, accuracy, timeliness }) {
      const setItem = (node, ok, label) => {
        node.classList.toggle("fail", !ok);
        node.innerHTML = `<span>${ok ? "✓" : "✕"}</span> ${label}`;
      };
      setItem(el.critDelivery, delivery, "Delivery (التوصيل الصحيح)");
      setItem(el.critAccuracy, accuracy, "Accuracy (دقة البيانات)");
      setItem(el.critTimeliness, timeliness, "Timeliness (الوقت المناسب)");
    },
    updateMetrics(m) {
      el.metricTransit.textContent = m.transit;
      el.metricResponse.textContent = m.response;
      el.metricReliability.textContent = m.reliability;
      el.metricSecurity.textContent = m.security;
      el.signalStrengthBadge.textContent = `Signal: ${m.signal}%`;
      el.signalStatusText.textContent = m.transit === "Failed" ? "Transmission Failed" : "Idle / Complete";
    },
    log(msg, level = "info") {
      const entry = document.createElement("div");
      entry.className = `log-entry ${level}`;
      const time = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
      entry.innerHTML = `<span class="log-time">${time}</span><span>${msg}</span>`;
      el.eventLog.prepend(entry);
    },
    onStepWaiting(waiting) {
      el.btnNextStep.classList.toggle("hidden", !waiting);
    },
    spawnReflectionRing(x, y) {
      const ns = "http://www.w3.org/2000/svg";
      const circle = document.createElementNS(ns, "circle");
      circle.setAttribute("cx", x);
      circle.setAttribute("cy", y);
      circle.setAttribute("r", "6");
      circle.setAttribute("fill", "none");
      circle.setAttribute("stroke", "#fb7185");
      circle.setAttribute("stroke-width", "3");
      el.effectsLayer.appendChild(circle);

      const start = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - start) / 650);
        circle.setAttribute("r", String(6 + p * 45));
        circle.setAttribute("opacity", String(1 - p));
        if (p < 1) requestAnimationFrame(step);
        else circle.remove();
      };
      requestAnimationFrame(step);
    },
    animatePacket(from, to, label, color, durationMs, token) {
      return new Promise((resolve) => {
        const ns = "http://www.w3.org/2000/svg";
        const g = document.createElementNS(ns, "g");
        const dot = document.createElementNS(ns, "circle");
        dot.setAttribute("r", "8");
        dot.setAttribute("fill", color);
        dot.setAttribute("stroke", "#ffffff");
        dot.setAttribute("stroke-width", "2");
        dot.setAttribute("filter", "url(#glowCyan)");

        const bg = document.createElementNS(ns, "rect");
        bg.setAttribute("rx", "4");
        bg.setAttribute("ry", "4");
        bg.setAttribute("height", "16");
        bg.setAttribute("fill", "rgba(7,11,20,0.9)");
        bg.setAttribute("stroke", color);
        bg.setAttribute("stroke-width", "1");

        const txt = document.createElementNS(ns, "text");
        txt.setAttribute("fill", "#f8fafc");
        txt.setAttribute("font-size", "9.5");
        txt.setAttribute("font-family", "JetBrains Mono, monospace");
        txt.setAttribute("text-anchor", "middle");
        txt.textContent = label;

        g.appendChild(dot);
        g.appendChild(bg);
        g.appendChild(txt);
        el.packetsLayer.appendChild(g);

        const w = Math.max(38, label.length * 6.2 + 10);
        bg.setAttribute("width", String(w));
        bg.setAttribute("x", String(-w / 2));
        bg.setAttribute("y", "-28");
        txt.setAttribute("y", "-17");

        const start = performance.now();
        const tick = (now) => {
          if (token !== engine._cancelToken) {
            g.remove();
            resolve();
            return;
          }
          const t = Math.min(1, (now - start) / Math.max(120, durationMs));
          const x = from.x + (to.x - from.x) * t;
          const y = from.y + (to.y - from.y) * t;
          g.setAttribute("transform", `translate(${x}, ${y})`);
          if (t < 1) {
            requestAnimationFrame(tick);
          } else {
            g.remove();
            resolve();
          }
        };
        requestAnimationFrame(tick);
      });
    }
  });

  // Draw SVG background grid once
  function drawBackgroundGrid() {
    const ns = "http://www.w3.org/2000/svg";
    for (let x = 0; x <= 820; x += 40) {
      const l = document.createElementNS(ns, "line");
      l.setAttribute("x1", x);
      l.setAttribute("y1", 0);
      l.setAttribute("x2", x);
      l.setAttribute("y2", 500);
      l.setAttribute("stroke", "#38bdf8");
      l.setAttribute("stroke-width", "0.5");
      el.gridLayer.appendChild(l);
    }
    for (let y = 0; y <= 500; y += 40) {
      const l = document.createElementNS(ns, "line");
      l.setAttribute("x1", 0);
      l.setAttribute("y1", y);
      l.setAttribute("x2", 820);
      l.setAttribute("y2", y);
      l.setAttribute("stroke", "#38bdf8");
      l.setAttribute("stroke-width", "0.5");
      el.gridLayer.appendChild(l);
    }
  }

  function loadTopology(type) {
    engine.abort();
    state.topoType = type;
    state.graph = Topologies.build(type, state.nodeCount, {
      treeSecondaryType: state.treeSecondaryType
    });

    // Update top tabs
    el.topoTabs.querySelectorAll(".topo-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.topo === type);
    });

    // Toolbar toggles
    const isHybrid = type === "hybrid";
    el.nodeStepper.classList.toggle("hidden", isHybrid);
    el.btnTreeHubType.classList.toggle("hidden", type !== "tree");
    el.nodeCountLabel.textContent = `${state.nodeCount} أجهزة`;

    const spec = Curriculum.TOPOLOGIES[type];
    el.topoBadge.textContent = `${spec.nameEn} • ${spec.lineConfig.split("(")[0].trim()} • ${spec.relationship.split("(")[0].trim()}`;
    el.formulaBadge.textContent = spec.formulaLabel(state.nodeCount);

    // Populate sender / receiver selects
    const hosts = state.graph.nodes.filter((n) => n.kind === "host");
    el.selectSender.innerHTML = hosts.map((h) => `<option value="${h.id}">${h.label} (${h.ip})</option>`).join("");
    el.selectReceiver.innerHTML = hosts.map((h) => `<option value="${h.id}">${h.label} (${h.ip})</option>`).join("");

    state.senderId = hosts[0].id;
    state.receiverId = hosts[Math.min(2, hosts.length - 1)].id;
    if (state.senderId === state.receiverId && hosts.length > 1) state.receiverId = hosts[1].id;
    el.selectSender.value = state.senderId;
    el.selectReceiver.value = state.receiverId;

    el.stageAlert.classList.add("hidden");
    renderGraph();
    renderGuideTab();
    renderProtocolStack();
    engine.cb.log(`تم تحميل طبولوجيا ${spec.nameAr} (${spec.formulaLabel(state.nodeCount)}).`, "info");
  }

  function renderGraph() {
    const ns = "http://www.w3.org/2000/svg";
    const g = state.graph;
    const nodeMap = Object.fromEntries(g.nodes.map((n) => [n.id, n]));

    el.zonesLayer.innerHTML = "";
    el.linksLayer.innerHTML = "";
    el.nodesLayer.innerHTML = "";

    // Hybrid zones
    (g.zones || []).forEach((z) => {
      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("x", z.x);
      rect.setAttribute("y", z.y);
      rect.setAttribute("width", z.w);
      rect.setAttribute("height", z.h);
      rect.setAttribute("rx", "12");
      rect.setAttribute("fill", z.color);
      rect.setAttribute("stroke", "rgba(148,163,184,0.22)");
      rect.setAttribute("stroke-dasharray", "5 4");
      el.zonesLayer.appendChild(rect);

      const lbl = document.createElementNS(ns, "text");
      lbl.setAttribute("x", z.x + 12);
      lbl.setAttribute("y", z.y + 18);
      lbl.setAttribute("fill", "#94a3b8");
      lbl.setAttribute("font-size", "10.5");
      lbl.setAttribute("font-family", "JetBrains Mono, monospace");
      lbl.textContent = z.label;
      el.zonesLayer.appendChild(lbl);
    });

    // Links
    g.links.forEach((link) => {
      const a = nodeMap[link.from];
      const b = nodeMap[link.to];
      if (!a || !b) return;

      const line = document.createElementNS(ns, "line");
      line.setAttribute("x1", a.x);
      line.setAttribute("y1", a.y);
      line.setAttribute("x2", b.x);
      line.setAttribute("y2", b.y);
      line.setAttribute("data-link-id", link.id);
      line.setAttribute(
        "class",
        `net-link ${link.kind === "backbone" ? "backbone" : ""} ${link.fault ? "fault" : ""}`
      );
      line.addEventListener("click", () => onLinkClick(link));
      el.linksLayer.appendChild(line);

      // Ring directional arrow
      if (link.directed && !link.fault) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
        const arrow = document.createElementNS(ns, "polygon");
        arrow.setAttribute("points", "-5,-4 6,0 -5,4");
        arrow.setAttribute("fill", "#38bdf8");
        arrow.setAttribute("transform", `translate(${mx},${my}) rotate(${ang})`);
        arrow.style.pointerEvents = "none";
        el.linksLayer.appendChild(arrow);
      }

      // Fault break badge
      if (link.fault) {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const badge = document.createElementNS(ns, "text");
        badge.setAttribute("x", mx);
        badge.setAttribute("y", my + 4);
        badge.setAttribute("text-anchor", "middle");
        badge.setAttribute("font-size", "14");
        badge.setAttribute("fill", "#fb7185");
        badge.textContent = "✂";
        badge.style.pointerEvents = "none";
        el.linksLayer.appendChild(badge);
      }
    });

    // Nodes
    g.nodes.forEach((node) => {
      const group = document.createElementNS(ns, "g");
      group.setAttribute("transform", `translate(${node.x}, ${node.y})`);
      group.setAttribute("data-node-id", node.id);

      const classes = ["net-node"];
      if (node.kind !== "host") classes.push("hub");
      if (node.id === state.senderId) classes.push("sender");
      if (node.id === state.receiverId) classes.push("receiver");
      if (node.fault) classes.push("fault");
      group.setAttribute("class", classes.join(" "));

      if (node.kind === "tap") {
        const c = document.createElementNS(ns, "circle");
        c.setAttribute("r", "6");
        c.setAttribute("fill", "#38bdf8");
        c.setAttribute("stroke", "#070b14");
        c.setAttribute("stroke-width", "2");
        group.appendChild(c);
      } else if (node.kind === "terminator") {
        const rect = document.createElementNS(ns, "rect");
        rect.setAttribute("x", "-14");
        rect.setAttribute("y", "-11");
        rect.setAttribute("width", "28");
        rect.setAttribute("height", "22");
        rect.setAttribute("rx", "4");
        rect.setAttribute("class", "node-body");
        group.appendChild(rect);
        const t = document.createElementNS(ns, "text");
        t.setAttribute("y", "3");
        t.setAttribute("class", "node-sub");
        t.textContent = "50Ω";
        group.appendChild(t);
      } else {
        const isInfra = node.kind === "hub" || node.kind === "router" || node.kind === "switch";
        const body = document.createElementNS(ns, "rect");
        body.setAttribute("x", isInfra ? "-32" : "-26");
        body.setAttribute("y", isInfra ? "-20" : "-22");
        body.setAttribute("width", isInfra ? "64" : "52");
        body.setAttribute("height", isInfra ? "40" : "44");
        body.setAttribute("rx", isInfra ? "10" : "9");
        body.setAttribute("class", "node-body");
        group.appendChild(body);

        const icon = document.createElementNS(ns, "text");
        icon.setAttribute("y", "-2");
        icon.setAttribute("text-anchor", "middle");
        icon.setAttribute("font-size", "15");
        icon.textContent =
          node.kind === "router" ? "🌐" : node.kind === "switch" ? "🔀" : node.kind === "hub" ? "💠" : "🖥️";
        icon.style.pointerEvents = "none";
        group.appendChild(icon);

        const lbl = document.createElementNS(ns, "text");
        lbl.setAttribute("y", "14");
        lbl.setAttribute("class", "node-label");
        lbl.textContent = node.label;
        group.appendChild(lbl);

        const sub = document.createElementNS(ns, "text");
        sub.setAttribute("y", "34");
        sub.setAttribute("class", "node-sub");
        sub.textContent = node.kind === "host" ? `${node.ip} • ${node.shortMac}` : node.shortMac || "";
        group.appendChild(sub);

        if (node.fault) {
          const flt = document.createElementNS(ns, "text");
          flt.setAttribute("y", "-25");
          flt.setAttribute("text-anchor", "middle");
          flt.setAttribute("fill", "#fb7185");
          flt.setAttribute("font-size", "11");
          flt.setAttribute("font-weight", "bold");
          flt.textContent = "OFFLINE ✕";
          group.appendChild(flt);
        }
      }

      // Dragging + Click handling
      group.addEventListener("pointerdown", (e) => {
        if (node.kind === "tap" || node.kind === "terminator") return;
        state.draggingNode = node;
        state.dragMoved = false;
        group.setPointerCapture(e.pointerId);
      });

      group.addEventListener("pointermove", (e) => {
        if (!state.draggingNode || state.draggingNode.id !== node.id) return;
        const pt = clientToSvg(e.clientX, e.clientY);
        if (Math.hypot(pt.x - node.x, pt.y - node.y) > 3) {
          state.dragMoved = true;
          node.x = Math.max(40, Math.min(780, pt.x));
          node.y = Math.max(36, Math.min(460, pt.y));
          renderGraph();
        }
      });

      group.addEventListener("pointerup", () => {
        const wasDragged = state.dragMoved;
        state.draggingNode = null;
        if (!wasDragged) onNodeClick(node);
      });

      el.nodesLayer.appendChild(group);
    });
  }

  function clientToSvg(cx, cy) {
    const rect = el.networkSvg.getBoundingClientRect();
    return {
      x: ((cx - rect.left) / rect.width) * 820,
      y: ((cy - rect.top) / rect.height) * 500
    };
  }

  function onLinkClick(link) {
    if (!state.faultMode) {
      el.btnFaultMode.classList.add("active");
      state.faultMode = true;
      el.canvasWrap.classList.add("fault-mode-cursor");
    }
    link.fault = !link.fault;
    renderGraph();
    engine.cb.log(
      link.fault
        ? `تم قطع الكابل (${link.id}) لمحاكاة العطل.`
        : `تم إصلاح الكابل (${link.id}).`,
      link.fault ? "warn" : "ok"
    );
  }

  function onNodeClick(node) {
    if (state.faultMode) {
      if (node.kind === "tap" || node.kind === "terminator") return;
      node.fault = !node.fault;
      renderGraph();
      engine.cb.log(
        node.fault
          ? `تم تعطيل الجهاز (${node.label}) لمحاكاة العطل.`
          : `تمت إعادة تشغيل الجهاز (${node.label}).`,
        node.fault ? "warn" : "ok"
      );
      return;
    }

    if (node.kind !== "host") return;
    // Toggle between sender and receiver conveniently
    if (node.id !== state.senderId && node.id !== state.receiverId) {
      state.receiverId = node.id;
      el.selectReceiver.value = node.id;
    } else if (node.id === state.receiverId) {
      // swap sender & receiver
      const prev = state.senderId;
      state.senderId = state.receiverId;
      state.receiverId = prev;
      el.selectSender.value = state.senderId;
      el.selectReceiver.value = state.receiverId;
    }
    renderGraph();
  }

  // Pixel Grid & Data Representation (Lecture 1)
  function renderPixelGrid() {
    el.pixelGrid.innerHTML = "";
    const depth = Number(el.selectImageDepth.value);
    state.imageDepth = depth;

    state.pixelGrid.forEach((val, idx) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "pixel-cell";
      const colors1 = ["#0f172a", "#f8fafc"];
      const colors2 = ["#0f172a", "#475569", "#94a3b8", "#f8fafc"];
      const normalized = depth === 1 ? (val > 0 ? 1 : 0) : val % 4;
      cell.style.background = depth === 1 ? colors1[normalized] : colors2[normalized];
      cell.addEventListener("click", () => {
        state.pixelGrid[idx] = depth === 1 ? (state.pixelGrid[idx] ? 0 : 1) : (state.pixelGrid[idx] + 1) % 4;
        renderPixelGrid();
        updateBitsPreview();
      });
      el.pixelGrid.appendChild(cell);
    });

    el.pixelBitsSummary.textContent = `16 pixels × ${depth} bit = ${16 * depth} bits`;
  }

  function updateBitsPreview() {
    const encoded = Curriculum.encodeData(
      state.dataType,
      el.inputMessage.value,
      state.pixelGrid,
      state.imageDepth
    );
    el.liveBitsPreview.textContent = encoded.bits;
    engine.activeBits = encoded.rawBits;
    return encoded;
  }

  function renderProtocolStack() {
    const model = el.selectModel.value;
    const layers = Curriculum.getLayersDefinition(model);
    el.hostLayersCount.textContent = model === "osi" ? "7 Layers" : "5 Layers";

    el.stackContainer.innerHTML = layers
      .map(
        (l) => `
      <div class="layer-card" data-layer="${l.id}">
        <div class="layer-top">
          <span class="layer-name">${l.name}</span>
          <span class="pdu-badge">${l.pdu}</span>
        </div>
        <div class="layer-detail">Ready — waiting for transmission</div>
      </div>`
      )
      .join("");
  }

  function renderGuideTab() {
    const spec = Curriculum.TOPOLOGIES[state.topoType];
    el.topoGuideContent.innerHTML = `
      <div class="guide-card">
        <h3>${spec.nameAr} — ${spec.nameEn}</h3>
        <p>${spec.summaryAr}</p>
        <div class="guide-meta-pills">
          <span class="guide-pill">${spec.lineConfig}</span>
          <span class="guide-pill">${spec.relationship}</span>
          <span class="guide-pill">${spec.category}</span>
        </div>
      </div>
      <div class="guide-card">
        <h3>✅ المزايا (Advantages)</h3>
        <ul>${spec.advantagesAr.map((a) => `<li>${a}</li>`).join("")}</ul>
      </div>
      <div class="guide-card">
        <h3>⚠️ العيوب (Disadvantages)</h3>
        <ul>${spec.disadvantagesAr.map((d) => `<li>${d}</li>`).join("")}</ul>
      </div>
    `;
  }

  function renderCompareModal() {
    const rows = Object.values(Curriculum.TOPOLOGIES)
      .map(
        (t) => `
      <tr>
        <td><strong>${t.nameAr}</strong><br><small style="color:#94a3b8">${t.nameEn}</small></td>
        <td>${t.lineConfig}</td>
        <td>${t.relationship}</td>
        <td>${t.formulaLabel(state.nodeCount)}</td>
        <td>${t.costLevel}</td>
        <td>${t.faultTolerance}</td>
      </tr>`
      )
      .join("");

    el.compareTableWrap.innerHTML = `
      <table class="compare-table">
        <thead>
          <tr>
            <th>النوع (Topology)</th>
            <th>تهيئة الخط (Line Config)</th>
            <th>العلاقة (Relationship)</th>
            <th>الروابط لـ ${state.nodeCount} أجهزة</th>
            <th>التكلفة (Cost)</th>
            <th>تحمل الأعطال (Robustness)</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  // Physical Layer Oscilloscope Canvas Loop
  function startSignalLoop() {
    const ctx = el.signalCanvas.getContext("2d");
    const draw = () => {
      const w = el.signalCanvas.width;
      const h = el.signalCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // Center baseline
      ctx.strokeStyle = "rgba(148,163,184,0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const bits = engine.activeBits || "01010101";
      const stepPx = 22;
      const speedShift = engine.signalActive ? (engine.signalPhase += 2.2 * engine.speed) : engine.signalPhase;

      ctx.lineWidth = 2.2;
      ctx.strokeStyle = engine.signalNoisy ? "#fb7185" : engine.signalActive ? "#38bdf8" : "#34d399";
      ctx.beginPath();

      const amp = (h / 2 - 8) * (engine.signalStrength / 100);
      if (engine.mediumType === "wireless") {
        // Sine modulated carrier wave
        for (let x = 0; x < w; x++) {
          const bitIdx = Math.floor((x + speedShift) / stepPx) % bits.length;
          const bit = bits[bitIdx] === "1" ? 1 : 0.35;
          const noise = engine.signalNoisy ? (Math.random() - 0.5) * 14 : 0;
          const y = h / 2 + Math.sin((x + speedShift) * 0.22) * amp * bit + noise;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      } else {
        // NRZ Digital Signal (Electrical / Optical pulses)
        let prevY = h / 2;
        for (let x = 0; x < w; x += 4) {
          const bitIdx = Math.floor((x + speedShift) / stepPx) % bits.length;
          const bit = bits[bitIdx] === "1";
          const noise = engine.signalNoisy ? (Math.random() - 0.5) * 16 : 0;
          const y = (bit ? h / 2 - amp : h / 2 + amp) + noise;
          if (x === 0) ctx.moveTo(x, y);
          else {
            ctx.lineTo(x, prevY);
            ctx.lineTo(x, y);
          }
          prevY = y;
        }
      }
      ctx.stroke();
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  function triggerSend(duplexSimultaneous = false) {
    const encodedData = updateBitsPreview();
    if (state.senderId === state.receiverId) {
      engine.cb.showAlert("المرسل والمستقبل نفس الجهاز! اختر جهازاً آخر.", "warn");
      return;
    }
    engine.runTransmission({
      graph: state.graph,
      srcId: state.senderId,
      dstId: state.receiverId,
      broadcast: false,
      encodedData,
      dataFlow: el.selectDataFlow.value,
      medium: el.selectMedium.value,
      appProto: el.selectAppProto.value,
      model: el.selectModel.value,
      transport: el.selectTransport.value,
      injectError: el.chkInjectError.checked,
      encrypt: el.chkEncrypt.checked,
      duplexSimultaneous
    });
  }

  // Event Wiring
  el.topoTabs.addEventListener("click", (e) => {
    const btn = e.target.closest(".topo-tab");
    if (btn) loadTopology(btn.dataset.topo);
  });

  el.selectSender.addEventListener("change", () => {
    state.senderId = el.selectSender.value;
    renderGraph();
  });

  el.selectReceiver.addEventListener("change", () => {
    state.receiverId = el.selectReceiver.value;
    renderGraph();
  });

  el.dataTypeGroup.addEventListener("click", (e) => {
    const pill = e.target.closest(".pill");
    if (!pill) return;
    el.dataTypeGroup.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    state.dataType = pill.dataset.datatype;

    el.textInputWrap.classList.toggle("hidden", state.dataType !== "text" && state.dataType !== "numbers");
    el.imageEditorWrap.classList.toggle("hidden", state.dataType !== "image");
    if (state.dataType === "numbers" && !/^\d+$/.test(el.inputMessage.value)) {
      el.inputMessage.value = "2026";
    } else if (state.dataType === "text" && /^\d+$/.test(el.inputMessage.value)) {
      el.inputMessage.value = "Hello Net!";
    }
    updateBitsPreview();
  });

  el.inputMessage.addEventListener("input", updateBitsPreview);
  el.selectImageDepth.addEventListener("change", () => {
    renderPixelGrid();
    updateBitsPreview();
  });

  el.selectMedium.addEventListener("change", () => {
    engine.mediumType = el.selectMedium.value;
  });

  el.selectModel.addEventListener("change", renderProtocolStack);

  el.btnNodePlus.addEventListener("click", () => {
    if (state.nodeCount < 8) {
      state.nodeCount++;
      loadTopology(state.topoType);
    }
  });

  el.btnNodeMinus.addEventListener("click", () => {
    const min = state.topoType === "tree" ? 4 : 3;
    if (state.nodeCount > min) {
      state.nodeCount--;
      loadTopology(state.topoType);
    }
  });

  el.btnTreeHubType.addEventListener("click", () => {
    state.treeSecondaryType = state.treeSecondaryType === "active" ? "passive" : "active";
    el.treeHubTypeLabel.textContent =
      state.treeSecondaryType === "active" ? "Secondary: Active Hub" : "Secondary: Passive Hub";
    loadTopology("tree");
  });

  el.btnFaultMode.addEventListener("click", () => {
    state.faultMode = !state.faultMode;
    el.btnFaultMode.classList.toggle("active", state.faultMode);
    el.canvasWrap.classList.toggle("fault-mode-cursor", state.faultMode);
    if (state.faultMode) {
      engine.cb.showAlert("وضع الأعطال مفعّل: انقر على أي كابل لقطعه أو على أي جهاز/Hub لتعطيله!", "warn");
    } else {
      el.stageAlert.classList.add("hidden");
    }
  });

  el.btnRestoreAll.addEventListener("click", () => {
    state.graph.nodes.forEach((n) => (n.fault = false));
    state.graph.links.forEach((l) => (l.fault = false));
    el.stageAlert.classList.add("hidden");
    renderGraph();
    engine.cb.log("تم إصلاح جميع الكابلات والأجهزة المعطلة.", "ok");
  });

  el.btnSend.addEventListener("click", () => triggerSend(false));
  el.btnSendDuplex.addEventListener("click", () => triggerSend(true));
  el.chkStepMode.addEventListener("change", () => engine.setStepMode(el.chkStepMode.checked));
  el.btnNextStep.addEventListener("click", () => engine.nextStep());
  el.rangeSpeed.addEventListener("input", () => engine.setSpeed(el.rangeSpeed.value));

  // Right Tabs
  document.querySelectorAll(".rtab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".rtab").forEach((t) => t.classList.remove("active"));
      document.querySelectorAll(".rtab-content").forEach((c) => c.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`rtab-${tab.dataset.rtab}`).classList.add("active");
    });
  });

  el.btnClearLog.addEventListener("click", () => (el.eventLog.innerHTML = ""));

  // Compare Modal
  el.btnCompare.addEventListener("click", () => {
    renderCompareModal();
    el.compareModal.classList.remove("hidden");
  });
  el.btnCloseModal.addEventListener("click", () => el.compareModal.classList.add("hidden"));
  el.modalBackdrop.addEventListener("click", () => el.compareModal.classList.add("hidden"));

  // Language Toggle (AR / EN labels for key titles)
  if (el.btnLang) {
    el.btnLang.addEventListener("click", () => {
    state.lang = state.lang === "ar" ? "en" : "ar";
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = state.lang;
    const dict = {
      ar: {
        appTitle: "محاكي طبولوجيا الشبكات ونقل البيانات",
        appSub: "مبني على منهج المحاضرات د. احمد رعد : أنواع الشبكات، تدفق البيانات، والطبقات",
        compareBtn: "مقارنة الطبولوجيا",
        sendBtn: "إرسال البيانات",
        duplexTestBtn: "إرسال متزامن A⇄B",
        faultModeBtn: "وضع قطع الكابلات/الأعطال",
        restoreBtn: "إصلاح الكل",
        tabLayers: "التغليف والطبقات",
        tabMetrics: "الأداء والسجل",
        tabGuide: "ملخص"
      },
      en: {
        appTitle: "Network Topology & Data Transmission Simulator",
        appSub: "Network Topologies, Data Flow & Protocol Layering",
        compareBtn: "Compare Topologies",
        sendBtn: "Send Data",
        duplexTestBtn: "Simultaneous A⇄B",
        faultModeBtn: "Fault / Cut Cable Mode",
        restoreBtn: "Restore All",
        tabLayers: "Encapsulation & Layers",
        tabMetrics: "Metrics & Log",
        tabGuide: "Summary"
      }
    }[state.lang];
    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.getAttribute("data-i18n");
      if (dict[key]) node.textContent = dict[key];
    });
    });
  }

  // Theme Toggle (Light / Dark)
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("netsim-theme", theme);
    if (el.btnTheme) {
      el.btnTheme.textContent = theme === "light" ? "🌙 ليلي" : "☀️ نهاري";
    }
  }
  applyTheme(localStorage.getItem("netsim-theme") || "dark");
  if (el.btnTheme) {
    el.btnTheme.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "dark";
      applyTheme(current === "light" ? "dark" : "light");
    });
  }

  // Smooth transition back to home
  const homeLink = document.querySelector('a[href="index.html"]');
  if (homeLink) {
    homeLink.addEventListener("click", (e) => {
      e.preventDefault();
      document.body.classList.add("leaving");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 260);
    });
  }

  // Boot
  drawBackgroundGrid();
  renderPixelGrid();
  updateBitsPreview();
  loadTopology("mesh");
  startSignalLoop();
})();
