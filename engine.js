window.NetSim = window.NetSim || {};

window.NetSim.Engine = class SimEngine {
  constructor(callbacks) {
    this.cb = callbacks; // UI hooks
    this.isRunning = false;
    this.stepMode = false;
    this.speed = 1;
    this._stepResolver = null;
    this._cancelToken = 0;
    this.signalPhase = 0;
    this.activeBits = "0100100001101001";
    this.signalActive = false;
    this.signalNoisy = false;
    this.signalStrength = 100;
    this.mediumType = "fiber";
  }

  setSpeed(val) {
    this.speed = Number(val) || 1;
  }

  setStepMode(enabled) {
    this.stepMode = !!enabled;
    if (!enabled && this._stepResolver) {
      const r = this._stepResolver;
      this._stepResolver = null;
      r();
    }
  }

  nextStep() {
    if (this._stepResolver) {
      const r = this._stepResolver;
      this._stepResolver = null;
      r();
    }
  }

  abort() {
    this._cancelToken++;
    this.isRunning = false;
    this.signalActive = false;
    this.signalNoisy = false;
    if (this._stepResolver) {
      const r = this._stepResolver;
      this._stepResolver = null;
      r();
    }
  }

  async _wait(ms, token) {
    if (token !== this._cancelToken) throw new Error("CANCELLED");
    const adjusted = Math.max(80, ms / this.speed);
    await new Promise((res) => setTimeout(res, adjusted));
    if (token !== this._cancelToken) throw new Error("CANCELLED");
  }

  async _pauseIfStep(token) {
    if (token !== this._cancelToken) throw new Error("CANCELLED");
    if (!this.stepMode) return;
    this.cb.onStepWaiting(true);
    await new Promise((res) => {
      this._stepResolver = res;
    });
    this.cb.onStepWaiting(false);
    if (token !== this._cancelToken) throw new Error("CANCELLED");
  }

  /**
   * Main simulation entry point
   */
  async runTransmission(params) {
    const token = ++this._cancelToken;
    this.isRunning = true;
    this.mediumType = params.medium;
    this.signalStrength = 100;
    this.signalNoisy = false;

    const {
      graph,
      srcId,
      dstId,
      broadcast,
      encodedData,
      dataFlow,
      medium,
      appProto,
      model,
      transport,
      injectError,
      encrypt,
      duplexSimultaneous
    } = params;

    const nodeMap = Object.fromEntries(graph.nodes.map((n) => [n.id, n]));
    const src = nodeMap[srcId];
    const dst = nodeMap[dstId];
    const mediumSpec = window.NetSim.Curriculum.MEDIA[medium];
    const appPort = window.NetSim.Curriculum.APP_PROTOCOLS[appProto].port;
    const srcPort = 49152;
    this.activeBits = encodedData.rawBits || "01010101";

    try {
      this.cb.resetVisuals();
      this.cb.setCriteria({ delivery: true, accuracy: true, timeliness: true });

      // Check Data Flow Mode if simultaneous requested
      if (duplexSimultaneous) {
        if (dataFlow === "simplex") {
          this.cb.showAlert(
            "وضع Simplex أحادي الاتجاه: يمكن لـ " + src.label + " الإرسال فقط، ولا يستطيع " + dst.label + " الرد عبر نفس القناة!",
            "warn"
          );
          this.cb.log(`Simplex Block: ${dst.label} cannot transmit back in unidirectional Simplex mode.`, "warn");
        } else if (dataFlow === "half") {
          this.cb.showAlert(
            "وضع Half-Duplex: لا يمكن الإرسال معاً! سترسل " + src.label + " أولاً ثم يتناوب " + dst.label + " بعد انتهاء القناة.",
            "info"
          );
          this.cb.log(`Half-Duplex Turn-Taking: ${src.label} acquires channel first; ${dst.label} waits.`, "warn");
        } else {
          this.cb.showAlert(
            "وضع Full-Duplex: إرسال واستقبال متزامن في نفس اللحظة بين " + src.label + " و " + dst.label + "!",
            "info"
          );
          this.cb.log(`Full-Duplex: Simultaneous bidirectional transmission A ⇄ B started.`, "ok");
        }
      }

      // Compute topology route first to validate physical connectivity
      const route = window.NetSim.Topologies.computeRoute(graph, srcId, dstId, broadcast);

      // PHASE 1: ENCAPSULATION AT SOURCE HOST (Lectures 4, 5, 6)
      this.cb.setPhase("تغليف البيانات في المرسل (Encapsulation at Source Host)");
      this.cb.highlightComponents(["message", "sender", "protocol"]);
      this.cb.highlightDevicePill("host");

      const segCount = transport === "TCP" && encodedData.bitCount > 48 ? 2 : 1;
      const firstNextHopId = this._getFirstNextHop(route, dstId);
      const firstMacDst = firstNextHopId && nodeMap[firstNextHopId] ? nodeMap[firstNextHopId].shortMac || "NEXT" : "FF:FF";

      // Layer by layer down
      const layers = window.NetSim.Curriculum.getLayersDefinition(model);
      for (const layer of layers) {
        let detail = "";
        if (layer.id === "L7" || (layer.id === "L5" && model === "tcpip")) {
          detail = `App=${appProto} | Data="${encodedData.label}"${encrypt ? " [Encrypted]" : ""}`;
        } else if (layer.id === "L6") {
          detail = encrypt ? "Encryption (AES/TLS) + Encoding (ASCII/Pixel Bits)" : "Format Encoding (ASCII/Pixel Bits)";
        } else if (layer.id === "L5" && model === "osi") {
          detail = `Dialog Control & Synchronization (${dataFlow.toUpperCase()})`;
        } else if (layer.id === "L4") {
          detail =
            transport === "TCP"
              ? `TCP Segment | SrcPort:${srcPort} → DstPort:${appPort} | Seq:#1..${segCount} | Flow+Error Ctrl`
              : `UDP User Datagram | SrcPort:${srcPort} → DstPort:${appPort} | Connectionless`;
        } else if (layer.id === "L3") {
          detail = `IP Datagram | SrcIP:${src.ip} → DstIP:${broadcast ? "255.255.255.255" : dst.ip}`;
        } else if (layer.id === "L2") {
          detail = `Frame | SrcMAC:${src.shortMac} → NextMAC:${broadcast ? "FF:FF (Broadcast)" : firstMacDst} | [Trailer: FCS/CRC]`;
        } else if (layer.id === "L1") {
          detail = `Bits (${encodedData.bitCount} bits) → ${mediumSpec.signalType}`;
        }

        this.cb.highlightStackLayer(layer.id, detail, "encap");
        await this._wait(360, token);
        await this._pauseIfStep(token);
      }

      // Check for Topology / Physical Failure
      if (!route.ok) {
        this.signalActive = true;
        this.signalNoisy = true;
        this.cb.highlightComponents(["medium"]);

        if (route.errorType === "bus_reflection") {
          this.cb.showAlert(route.reason, "err");
          this.cb.log(route.reason, "err");
          await this._animateBusReflection(graph, route, token);
        } else {
          this.cb.showAlert(route.reason, "err");
          this.cb.log(route.reason, "err");
        }

        this.cb.setCriteria({ delivery: false, accuracy: false, timeliness: false });
        this.cb.updateMetrics({
          transit: "Failed",
          response: "Timeout",
          reliability: "Fault Detected",
          security: this._calcSecurity(graph.type, encrypt),
          signal: 0
        });
        this.isRunning = false;
        this.signalActive = false;
        return;
      }

      this.cb.log(`Route (${graph.type.toUpperCase()}): ${route.note}`, "info");

      // PHASE 2: PHYSICAL TRANSMISSION OVER TOPOLOGY
      this.cb.setPhase("نقل الإشارة عبر الشبكة (Physical & Link Transmission)");
      this.cb.highlightComponents(["medium", "sender", "receiver"]);
      this.signalActive = true;
      this.signalNoisy = injectError;

      const transmitOnce = async (isRetry = false) => {
        if (duplexSimultaneous && dataFlow === "full") {
          // Run both A->B and B->A in parallel!
          const revRoute = window.NetSim.Topologies.computeRoute(graph, dstId, srcId, false);
          await Promise.all([
            this._executeRouteAnimation(graph, route, src, dst, mediumSpec, injectError && !isRetry, token, "#38bdf8", "A→B"),
            revRoute.ok
              ? this._executeRouteAnimation(graph, revRoute, dst, src, mediumSpec, false, token, "#34d399", "B→A")
              : Promise.resolve()
          ]);
        } else {
          await this._executeRouteAnimation(graph, route, src, dst, mediumSpec, injectError && !isRetry, token, "#38bdf8");
          if (duplexSimultaneous && dataFlow === "half") {
            await this._wait(350, token);
            const revRoute = window.NetSim.Topologies.computeRoute(graph, dstId, srcId, false);
            if (revRoute.ok) {
              this.cb.log(`Half-Duplex: القناة أصبحت حرة؛ يبدأ ${dst.label} بالرد الآن.`, "info");
              await this._executeRouteAnimation(graph, revRoute, dst, src, mediumSpec, false, token, "#34d399", "Reply");
            }
          }
        }
      };

      await transmitOnce(false);

      // PHASE 3: DECAPSULATION & ERROR CHECKING AT DESTINATION (Lectures 4, 5, 6)
      this.cb.setPhase("فك التغليف والتحقق من الأخطاء في المستقبل (Decapsulation)");
      this.cb.highlightDevicePill("host");
      const reverseLayers = [...layers].reverse();

      for (const layer of reverseLayers) {
        if (layer.id === "L2" && injectError) {
          this.cb.highlightStackLayer(
            "L2",
            "FCS Trailer Error Check FAILED! Corrupted bits detected due to channel noise.",
            "error"
          );
          this.cb.log("Data Link (L2): الـ Trailer (FCS) اكتشف تلفاً في البتات!", "err");
          await this._wait(520, token);
          await this._pauseIfStep(token);

          if (transport === "TCP") {
            this.cb.showAlert("تم اكتشاف خطأ بالبتات! بروتوكول TCP يطلب إعادة الإرسال تلقائياً (Error Control).", "warn");
            this.cb.log("TCP Error Control: إرسال NAK / إعادة إرسال الحزمة التالفة تلقائياً...", "warn");
            this.signalNoisy = false;
            await this._wait(500, token);
            this.signalStrength = 100;
            await transmitOnce(true);
            this.cb.highlightStackLayer("L2", "Retransmitted Frame FCS Check: PASSED ✓", "decap");
          } else {
            this.cb.showAlert("فقدت البيانات! بروتوكول UDP لا يدعم إعادة الإرسال عند حدوث خطأ.", "err");
            this.cb.log("UDP: لا يوجد Error Control — تم إسقاط الحزمة التالفة!", "err");
            this.cb.setCriteria({ delivery: true, accuracy: false, timeliness: !encodedData.timely });
            this.cb.updateMetrics({
              transit: `${mediumSpec.baseTransitMs} ms`,
              response: "Packet Dropped",
              reliability: "Corrupted",
              security: this._calcSecurity(graph.type, encrypt),
              signal: this.signalStrength
            });
            this.isRunning = false;
            this.signalActive = false;
            return;
          }
        } else {
          this.cb.highlightStackLayer(layer.id, `Decapsulating ${layer.pdu} → Passed upward ✓`, "decap");
        }
        await this._wait(300, token);
        await this._pauseIfStep(token);
      }

      // SUCCESS!
      const hopCount = route.hops ? route.hops.length : route.branches?.[0]?.length || 1;
      const transitMs = Math.round(mediumSpec.baseTransitMs * hopCount + (encodedData.bitCount / mediumSpec.speedMbps) * 10);
      const responseMs = transitMs * 2 + (transport === "TCP" ? 6 : 1);

      this.cb.setPhase("اكتمل الإرسال بنجاح ✓ (Delivery, Accuracy & Timeliness Verified)");
      this.cb.log(
        `نجح الوصول إلى ${broadcast ? "جميع الأجهزة" : dst.label}: ${encodedData.bitCount} bits عبر ${hopCount} قفزة (${mediumSpec.speedLabel}).`,
        "ok"
      );
      this.cb.setCriteria({ delivery: true, accuracy: true, timeliness: true });
      this.cb.updateMetrics({
        transit: `${transitMs} ms`,
        response: `${responseMs} ms`,
        reliability: injectError && transport === "TCP" ? "Recovered (TCP)" : "100% Optimal",
        security: this._calcSecurity(graph.type, encrypt),
        signal: this.signalStrength
      });
    } catch (err) {
      if (err.message !== "CANCELLED") console.error(err);
    } finally {
      if (token === this._cancelToken) {
        this.isRunning = false;
        this.signalActive = false;
      }
    }
  }

  _getFirstNextHop(route, fallbackDstId) {
    if (!route.ok) return fallbackDstId;
    if (route.hops && route.hops.length) return route.hops[0].to;
    if (route.branches && route.branches.length && route.branches[0].length) return route.branches[0][0].to;
    return fallbackDstId;
  }

  _calcSecurity(topoType, encrypt) {
    if (encrypt) return "High (Encrypted)";
    if (topoType === "mesh") return "High (Dedicated Line)";
    if (topoType === "bus") return "Low (Shared Broadcast)";
    return "Medium";
  }

  async _executeRouteAnimation(graph, route, src, dst, mediumSpec, noisy, token, color, labelPrefix = "") {
    const nodeMap = Object.fromEntries(graph.nodes.map((n) => [n.id, n]));

    if (route.mode === "unicast") {
      let currentMac = src.shortMac;
      for (let i = 0; i < route.hops.length; i++) {
        const hop = route.hops[i];
        const fromNode = nodeMap[hop.from];
        const toNode = nodeMap[hop.to];

        this.cb.highlightLink(hop.linkId, true);
        const tag = labelPrefix ? `${labelPrefix} [${currentMac}→${toNode.shortMac || "HUB"}]` : `${currentMac}→${toNode.shortMac || toNode.label}`;
        await this.cb.animatePacket(fromNode, toNode, tag, noisy ? "#fb7185" : color, 650 / this.speed, token);
        this.cb.highlightLink(hop.linkId, false);

        // Attenuation & Repeater / Router behavior
        this.signalStrength = Math.max(25, this.signalStrength - mediumSpec.attenuationPerHop);
        if (hop.signalAction === "boost" || hop.signalAction === "repeater") {
          this.cb.flashRepeater(toNode.id);
          this.cb.highlightDevicePill("hub");
          this.signalStrength = 100;
          this.cb.log(`${toNode.label}: Repeater جدد الإشارة وأعاد قوتها إلى 100%.`, "info");
        } else if (hop.signalAction === "passive") {
          this.cb.highlightDevicePill("hub");
          this.signalStrength = Math.max(30, this.signalStrength - 15);
          this.cb.log(`${toNode.label} (Passive Hub): مرر الإشارة عبر المقاومات دون تجديد (قوة الإشارة ${this.signalStrength}%).`, "warn");
        }

        if (hop.isSwitch) {
          this.cb.highlightDevicePill("switch");
          this.cb.log(`${toNode.label} (L2 Switch): فحص عنوان MAC فقط دون فك تغليف IP (Layers 1–2).`, "info");
        }

        if (hop.isRouterSwap) {
          this.cb.highlightDevicePill("router");
          const nextHop = route.hops[i + 1];
          const nextMac = nextHop && nodeMap[nextHop.to] ? nodeMap[nextHop.to].shortMac : dst.shortMac;
          this.cb.highlightStackLayer(
            "L3",
            `Router L3: Decapsulated Frame → Read IP (${src.ip}→${dst.ip}) → Re-encapsulated New MAC (${toNode.shortMac}→${nextMac})`,
            "encap"
          );
          this.cb.log(
            `Router (${toNode.label}): فك الإطار وفحص عنوان IP الثابت (${src.ip}→${dst.ip}) ثم غلّف إطاراً جديداً بـ MAC الشبكة التالية!`,
            "ok"
          );
          currentMac = toNode.shortMac;
          await this._pauseIfStep(token);
        }

        this.cb.updateSignalBadge(this.signalStrength);
      }
    } else {
      // Broadcast or Bus Wave: run branches concurrently!
      const runBranch = async (branch) => {
        for (const hop of branch) {
          const fromNode = nodeMap[hop.from];
          const toNode = nodeMap[hop.to];
          this.cb.highlightLink(hop.linkId, true);
          const lbl = hop.busAccept === false ? "Discard (Not Me)" : hop.busAccept === true ? "Accept ✓" : "Signal";
          await this.cb.animatePacket(fromNode, toNode, lbl, hop.busAccept === false ? "#94a3b8" : color, 500 / this.speed, token);
          this.cb.highlightLink(hop.linkId, false);
          if (hop.signalAction === "attenuate") {
            this.signalStrength = Math.max(35, this.signalStrength - 8);
            this.cb.updateSignalBadge(this.signalStrength);
          }
        }
      };
      await Promise.all(route.branches.map(runBranch));
    }
  }

  async _animateBusReflection(graph, route, token) {
    const nodeMap = Object.fromEntries(graph.nodes.map((n) => [n.id, n]));
    const broken = route.reflectionAt;
    const midX = (nodeMap[broken.from].x + nodeMap[broken.to].x) / 2;
    const midY = (nodeMap[broken.from].y + nodeMap[broken.to].y) / 2;
    const breakPt = { x: midX, y: midY };

    const srcNode = nodeMap[route.srcTapId];
    // Travel toward break then bounce back!
    await this.cb.animatePacket(srcNode, breakPt, "Signal →", "#fbbf24", 450 / this.speed, token);
    this.cb.spawnReflectionRing(midX, midY);
    await this.cb.animatePacket(breakPt, srcNode, "⚡ Reflection Noise!", "#fb7185", 500 / this.speed, token);
  }
};
