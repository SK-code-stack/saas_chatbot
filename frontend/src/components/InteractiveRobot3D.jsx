'use client'

import { useEffect, useRef, useState } from 'react'

export default function InteractiveRobot3D({
  darkMode,
  compact = false,
  blastOff = false,
}) {
  const containerRef = useRef(null)
  const darkModeRef = useRef(darkMode)
  const blastOffRef = useRef(blastOff)
  const spinRef = useRef({ active: false, startTime: 0, visualDark: darkMode })
  const [webglError, setWebglError] = useState(false)

  useEffect(() => {
    blastOffRef.current = blastOff
  }, [blastOff])

  useEffect(() => {
    if (darkModeRef.current !== darkMode) {
      darkModeRef.current = darkMode
      spinRef.current = {
        active: true,
        startTime: performance.now(),
        visualDark: !darkMode,
      }
    }
  }, [darkMode])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let animationFrameId = null
    let renderer = null
    let scene = null
    let camera = null
    let isDisposed = false
    let resizeHandler = null

    const pointer = { x: 0, y: 0, hovered: false }

    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      const clientY = e.touches ? e.touches[0].clientY : e.clientY
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const normX = (clientX - centerX) / (window.innerWidth * 0.45)
      const normY = -(clientY - centerY) / (window.innerHeight * 0.45)
      pointer.x = Math.max(-1.15, Math.min(1.15, normX))
      pointer.y = Math.max(-1.15, Math.min(1.15, normY))
    }

    const handlePointerEnter = () => {
      pointer.hovered = true
    }

    const handlePointerLeave = () => {
      pointer.hovered = false
    }

    const handleDocumentLeave = () => {
      pointer.hovered = false
      pointer.x = 0
      pointer.y = 0
    }

    window.addEventListener('mousemove', handlePointerMove, { passive: true })
    window.addEventListener('touchmove', handlePointerMove, { passive: true })
    document.addEventListener('mouseleave', handleDocumentLeave)
    container.addEventListener('mouseenter', handlePointerEnter)
    container.addEventListener('mouseleave', handlePointerLeave)
    container.addEventListener('touchstart', handlePointerEnter, { passive: true })
    container.addEventListener('touchend', handlePointerLeave)

    const initThree = () => {
      try {
        const THREE = window.THREE
        if (!THREE || isDisposed || !container) return

        const width = container.clientWidth || (compact ? 76 : 460)
        const height = container.clientHeight || (compact ? 76 : 440)

        scene = new THREE.Scene()

        camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100)
        camera.position.set(0, 0.35, compact ? 6.2 : 8.8)

        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          precision: 'highp',
          stencil: false,
        })
        renderer.setSize(width, height)
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.toneMapping = THREE.ACESFilmicToneMapping
        renderer.toneMappingExposure = 1.18
        if (THREE.SRGBColorSpace) {
          renderer.outputColorSpace = THREE.SRGBColorSpace
        }

        container.innerHTML = ''
        container.appendChild(renderer.domElement)

        const maxAnisotropy = renderer.capabilities.getMaxAnisotropy
          ? renderer.capabilities.getMaxAnisotropy()
          : 8

        const envCanvas = document.createElement('canvas')
        envCanvas.width = 512
        envCanvas.height = 256
        const ectx = envCanvas.getContext('2d')
        const grad = ectx.createLinearGradient(0, 0, 0, 256)
        grad.addColorStop(0, '#FFFFFF')
        grad.addColorStop(0.45, '#CBD5E1')
        grad.addColorStop(0.55, '#475569')
        grad.addColorStop(1, '#1E293B')
        ectx.fillStyle = grad
        ectx.fillRect(0, 0, 512, 256)
        ectx.fillStyle = 'rgba(255,255,255,0.95)'
        ectx.fillRect(60, 24, 150, 48)
        ectx.fillStyle = 'rgba(147,197,253,0.82)'
        ectx.fillRect(310, 32, 140, 42)
        const envTex = new THREE.CanvasTexture(envCanvas)
        envTex.mapping = THREE.EquirectangularReflectionMapping
        envTex.anisotropy = maxAnisotropy
        scene.environment = envTex

        const normCanvas = document.createElement('canvas')
        normCanvas.width = 512
        normCanvas.height = 512
        const nctx = normCanvas.getContext('2d')
        nctx.fillStyle = 'rgb(128,128,255)'
        nctx.fillRect(0, 0, 512, 512)
        for (let y = 0; y < 512; y += 2) {
          const shade = 124 + Math.floor(Math.random() * 9)
          nctx.fillStyle = `rgb(${shade},128,255)`
          nctx.fillRect(0, y, 512, 1)
        }
        const normalMap = new THREE.CanvasTexture(normCanvas)
        normalMap.wrapS = THREE.RepeatWrapping
        normalMap.wrapT = THREE.RepeatWrapping
        normalMap.repeat.set(6, 6)
        normalMap.anisotropy = maxAnisotropy

        const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 1.15)
        scene.add(hemiLight)

        const keyLight = new THREE.DirectionalLight(0xffffff, 1.85)
        keyLight.position.set(4.5, 6.5, 6)
        scene.add(keyLight)

        const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.35)
        rimLight.position.set(-5, 3.5, -4.5)
        scene.add(rimLight)

        const fillLight = new THREE.PointLight(0x93c5fd, 0.9, 15)
        fillLight.position.set(-3.5, -1.5, 4)
        scene.add(fillLight)

        const shellMat = new THREE.MeshPhysicalMaterial({
          color: darkModeRef.current ? 0x222428 : 0xe2e8f0,
          metalness: 0.18,
          roughness: 0.24,
          clearcoat: 0.65,
          clearcoatRoughness: 0.18,
          normalMap,
          normalScale: new THREE.Vector2(0.08, 0.08),
        })

        const trimMat = new THREE.MeshStandardMaterial({
          color: darkModeRef.current ? 0x3a3d45 : 0x94a3b8,
          metalness: 0.65,
          roughness: 0.28,
          normalMap,
          normalScale: new THREE.Vector2(0.12, 0.12),
        })

        const jointMat = new THREE.MeshStandardMaterial({
          color: darkModeRef.current ? 0x16171a : 0x334155,
          metalness: 0.55,
          roughness: 0.35,
        })

        const visorMat = new THREE.MeshPhysicalMaterial({
          color: 0x090d16,
          metalness: 0.2,
          roughness: 0.08,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
        })

        const glowCyanMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x2563eb,
          emissiveIntensity: 1.8,
          roughness: 0.15,
        })

        const createRoundedRectShape = (w, h, r) => {
          const s = new THREE.Shape()
          const x = -w / 2
          const y = -h / 2
          s.moveTo(x + r, y)
          s.lineTo(x + w - r, y)
          s.quadraticCurveTo(x + w, y, x + w, y + r)
          s.lineTo(x + w, y + h - r)
          s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
          s.lineTo(x + r, y + h)
          s.quadraticCurveTo(x, y + h, x, y + h - r)
          s.lineTo(x, y + r)
          s.quadraticCurveTo(x, y, x + r, y)
          return s
        }

        const createCapsuleMesh = (radius, length, radialSegs, material) => {
          const segs = Math.max(radialSegs, 48)
          const group = new THREE.Group()
          const cyl = new THREE.Mesh(
            new THREE.CylinderGeometry(radius, radius, length, segs),
            material
          )
          const topCap = new THREE.Mesh(
            new THREE.SphereGeometry(radius, segs, Math.max(24, segs / 2)),
            material
          )
          topCap.position.y = length / 2
          const botCap = new THREE.Mesh(
            new THREE.SphereGeometry(radius, segs, Math.max(24, segs / 2)),
            material
          )
          botCap.position.y = -length / 2
          group.add(cyl, topCap, botCap)
          return group
        }

        const robotRoot = new THREE.Group()
        scene.add(robotRoot)

        const baseFoot = new THREE.Mesh(
          new THREE.CylinderGeometry(0.68, 0.86, 0.22, 64),
          trimMat
        )
        baseFoot.position.y = -1.62
        robotRoot.add(baseFoot)

        const baseRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.76, 0.045, 24, 64),
          glowCyanMat
        )
        baseRing.rotation.x = Math.PI / 2
        baseRing.position.y = -1.52
        robotRoot.add(baseRing)

        const lowerStem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.36, 0.56, 0.44, 64),
          jointMat
        )
        lowerStem.position.y = -1.32
        robotRoot.add(lowerStem)

        const pelvis = new THREE.Mesh(
          new THREE.SphereGeometry(0.66, 64, 48),
          shellMat
        )
        pelvis.scale.set(1.12, 0.62, 0.92)
        pelvis.position.y = -0.98
        robotRoot.add(pelvis)

        const waistCollar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.56, 0.58, 0.26, 64),
          trimMat
        )
        waistCollar.position.y = -0.74
        robotRoot.add(waistCollar)

        const torsoGroup = new THREE.Group()
        torsoGroup.position.y = -0.15
        robotRoot.add(torsoGroup)

        const torsoMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.92, 64, 64),
          shellMat
        )
        torsoMesh.scale.set(1.06, 0.88, 0.84)
        torsoGroup.add(torsoMesh)

        const chestBezel = new THREE.Mesh(
          new THREE.TorusGeometry(0.26, 0.045, 24, 48),
          trimMat
        )
        chestBezel.position.set(0, 0.06, 0.75)
        torsoGroup.add(chestBezel)

        const chestCore = new THREE.Mesh(
          new THREE.SphereGeometry(0.21, 32, 32),
          glowCyanMat
        )
        chestCore.scale.set(1, 1, 0.45)
        chestCore.position.set(0, 0.06, 0.74)
        torsoGroup.add(chestCore)

        const buildArm = (side) => {
          const armPivot = new THREE.Group()
          armPivot.position.set(side * 1.04, 0.18, 0)

          armPivot.add(
            new THREE.Mesh(new THREE.SphereGeometry(0.28, 32, 32), trimMat)
          )

          const upperArm = createCapsuleMesh(0.17, 0.42, 32, shellMat)
          upperArm.position.set(side * 0.14, -0.32, 0.04)
          upperArm.rotation.z = side * 0.22
          armPivot.add(upperArm)

          const elbowJoint = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 24, 24),
            jointMat
          )
          elbowJoint.position.set(side * 0.24, -0.62, 0.08)
          armPivot.add(elbowJoint)

          const forearm = createCapsuleMesh(0.16, 0.38, 32, shellMat)
          forearm.position.set(side * 0.24, -0.92, 0.18)
          forearm.rotation.x = -0.32
          armPivot.add(forearm)

          const hand = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 32, 32),
            trimMat
          )
          hand.scale.set(0.95, 1.12, 0.85)
          hand.position.set(side * 0.24, -1.2, 0.28)
          armPivot.add(hand)

          return armPivot
        }

        const leftArm = buildArm(-1)
        const rightArm = buildArm(1)
        torsoGroup.add(leftArm)
        torsoGroup.add(rightArm)

        const neckColumn = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.4, 0.36, 32),
          jointMat
        )
        neckColumn.position.y = 0.64
        torsoGroup.add(neckColumn)

        const headGroup = new THREE.Group()
        headGroup.position.y = 1.24
        torsoGroup.add(headGroup)

        const headShape = createRoundedRectShape(1.52, 1.06, 0.46)
        const headGeo = new THREE.ExtrudeGeometry(headShape, {
          depth: 0.72,
          bevelEnabled: true,
          bevelSegments: 20,
          steps: 2,
          bevelSize: 0.24,
          bevelThickness: 0.24,
          curveSegments: 32,
        })
        headGeo.center()
        headGroup.add(new THREE.Mesh(headGeo, shellMat))

        ;[-1, 1].forEach((side) => {
          const earBase = new THREE.Mesh(
            new THREE.CylinderGeometry(0.26, 0.26, 0.18, 32),
            trimMat
          )
          earBase.rotation.z = Math.PI / 2
          earBase.position.set(side * 1.02, 0, 0)
          headGroup.add(earBase)

          const earAntenna = createCapsuleMesh(0.045, 0.32, 24, trimMat)
          earAntenna.position.set(side * 1.06, 0.34, 0)
          headGroup.add(earAntenna)

          const earTip = new THREE.Mesh(
            new THREE.SphereGeometry(0.075, 24, 24),
            glowCyanMat
          )
          earTip.position.set(side * 1.06, 0.54, 0)
          headGroup.add(earTip)
        })

        const visorShape = createRoundedRectShape(1.36, 0.84, 0.36)
        const visorGeo = new THREE.ExtrudeGeometry(visorShape, {
          depth: 0.12,
          bevelEnabled: true,
          bevelSegments: 16,
          steps: 1,
          bevelSize: 0.08,
          bevelThickness: 0.08,
          curveSegments: 32,
        })
        visorGeo.center()
        const visorMesh = new THREE.Mesh(visorGeo, visorMat)
        visorMesh.position.z = 0.56
        headGroup.add(visorMesh)

        const leftEye = createCapsuleMesh(0.085, 0.12, 24, glowCyanMat)
        leftEye.position.set(-0.32, 0.08, 0.71)
        headGroup.add(leftEye)

        const rightEye = createCapsuleMesh(0.085, 0.12, 24, glowCyanMat)
        rightEye.position.set(0.32, 0.08, 0.71)
        headGroup.add(rightEye)

        const neutralMouth = createCapsuleMesh(0.032, 0.22, 24, glowCyanMat)
        neutralMouth.rotation.z = Math.PI / 2
        neutralMouth.position.set(0, -0.2, 0.71)
        headGroup.add(neutralMouth)

        const smileCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.22, -0.14, 0.71),
          new THREE.Vector3(-0.11, -0.24, 0.715),
          new THREE.Vector3(0, -0.27, 0.72),
          new THREE.Vector3(0.11, -0.24, 0.715),
          new THREE.Vector3(0.22, -0.14, 0.71),
        ])
        const smileMouth = new THREE.Mesh(
          new THREE.TubeGeometry(smileCurve, 24, 0.034, 12, false),
          glowCyanMat
        )
        smileMouth.scale.set(0.001, 0.001, 0.001)
        headGroup.add(smileMouth)

        const orbitItems = []
        if (!compact) {
          const orbitGroup = new THREE.Group()
          orbitGroup.position.y = 0.25
          orbitGroup.rotation.x = 0.24
          orbitGroup.rotation.z = -0.14
          scene.add(orbitGroup)

        const envBodyMat = new THREE.MeshStandardMaterial({
          color: 0x2563eb,
          emissive: 0x1d4ed8,
          emissiveIntensity: 0.25,
          roughness: 0.28,
          metalness: 0.15,
        })
        const envFlapMat = new THREE.MeshStandardMaterial({
          color: 0x1d4ed8,
          emissive: 0x1e40af,
          emissiveIntensity: 0.35,
          roughness: 0.25,
        })
        const bubbleBodyMat = new THREE.MeshStandardMaterial({
          color: 0x2563eb,
          emissive: 0x1d4ed8,
          emissiveIntensity: 0.28,
          roughness: 0.25,
          metalness: 0.15,
        })
        const bubbleDotMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xe0f2fe,
          emissiveIntensity: 0.65,
        })

        const createEnvelopeIcon = () => {
          const g = new THREE.Group()
          const cardShape = createRoundedRectShape(0.46, 0.32, 0.05)
          const cardGeo = new THREE.ExtrudeGeometry(cardShape, {
            depth: 0.05,
            bevelEnabled: true,
            bevelSegments: 6,
            bevelSize: 0.015,
            bevelThickness: 0.015,
          })
          cardGeo.center()
          g.add(new THREE.Mesh(cardGeo, envBodyMat))

          const flapShape = new THREE.Shape()
          flapShape.moveTo(-0.21, 0.13)
          flapShape.lineTo(0, -0.02)
          flapShape.lineTo(0.21, 0.13)
          flapShape.lineTo(0.18, 0.16)
          flapShape.lineTo(0, 0.03)
          flapShape.lineTo(-0.18, 0.16)
          flapShape.closePath()

          const flapGeo = new THREE.ExtrudeGeometry(flapShape, {
            depth: 0.06,
            bevelEnabled: true,
            bevelSegments: 4,
            bevelSize: 0.008,
            bevelThickness: 0.008,
          })
          flapGeo.center()
          const flapMesh = new THREE.Mesh(flapGeo, envFlapMat)
          flapMesh.position.set(0, 0.065, 0.018)
          g.add(flapMesh)
          return g
        }

        const createMessageBubbleIcon = () => {
          const g = new THREE.Group()
          const bShape = createRoundedRectShape(0.46, 0.32, 0.11)
          const bGeo = new THREE.ExtrudeGeometry(bShape, {
            depth: 0.06,
            bevelEnabled: true,
            bevelSegments: 8,
            bevelSize: 0.02,
            bevelThickness: 0.02,
          })
          bGeo.center()
          g.add(new THREE.Mesh(bGeo, bubbleBodyMat))

          const tailShape = new THREE.Shape()
          tailShape.moveTo(-0.12, -0.14)
          tailShape.lineTo(-0.19, -0.24)
          tailShape.lineTo(-0.03, -0.15)
          tailShape.closePath()
          const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
            depth: 0.05,
            bevelEnabled: true,
            bevelSegments: 4,
            bevelSize: 0.01,
            bevelThickness: 0.01,
          })
          tailGeo.center()
          const tailMesh = new THREE.Mesh(tailGeo, bubbleBodyMat)
          tailMesh.position.set(-0.11, -0.18, 0)
          g.add(tailMesh)

          ;[-0.1, 0, 0.1].forEach((dx) => {
            const dot = new THREE.Mesh(
              new THREE.SphereGeometry(0.028, 12, 12),
              bubbleDotMat
            )
            dot.position.set(dx, 0, 0.052)
            g.add(dot)
          })
          return g
        }

          const itemCount = 6
          for (let i = 0; i < itemCount; i++) {
            const item =
              i % 2 === 0 ? createEnvelopeIcon() : createMessageBubbleIcon()
            const angle = (i / itemCount) * Math.PI * 2
            item.position.set(Math.cos(angle) * 2.35, 0, Math.sin(angle) * 2.35)
            orbitGroup.add(item)
            orbitItems.push({ mesh: item, baseAngle: angle })
          }
        }

        if (!compact) {
          const shadowCanvas = document.createElement('canvas')
          shadowCanvas.width = 128
          shadowCanvas.height = 128
          const sctx = shadowCanvas.getContext('2d')
          const sgrad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60)
          sgrad.addColorStop(0, 'rgba(15, 23, 42, 0.32)')
          sgrad.addColorStop(1, 'rgba(15, 23, 42, 0)')
          sctx.fillStyle = sgrad
          sctx.fillRect(0, 0, 128, 128)
          const shadowTex = new THREE.CanvasTexture(shadowCanvas)
          const shadowPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(2.6, 1.2),
            new THREE.MeshBasicMaterial({
              map: shadowTex,
              transparent: true,
              depthWrite: false,
            })
          )
          shadowPlane.rotation.x = -Math.PI / 2
          shadowPlane.position.y = -1.76
          scene.add(shadowPlane)
        }

        resizeHandler = () => {
          if (!container || !renderer || !camera || isDisposed) return
          const w = container.clientWidth || 460
          const h = container.clientHeight || 440
          camera.aspect = w / h
          camera.updateProjectionMatrix()
          renderer.setSize(w, h)
        }
        window.addEventListener('resize', resizeHandler)

        let smileProgress = 0
        const clock = new THREE.Clock()

        const animate = () => {
          if (isDisposed || !renderer || !scene || !camera) return
          animationFrameId = requestAnimationFrame(animate)

          const t = clock.getElapsedTime()

          // Fast 360° Y-axis spin synced with light/dark theme transition (~380ms)
          let visualDark = darkModeRef.current
          if (spinRef.current.active) {
            const elapsed = performance.now() - spinRef.current.startTime
            const duration = 380
            const p = Math.min(1, elapsed / duration)
            const eased =
              p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
            robotRoot.rotation.y = eased * Math.PI * 2
            visualDark = p >= 0.35 ? darkModeRef.current : spinRef.current.visualDark
            if (p >= 1) {
              spinRef.current.active = false
              robotRoot.rotation.y = 0
              visualDark = darkModeRef.current
            }
          } else {
            robotRoot.rotation.y = 0
          }

          shellMat.color.setHex(visualDark ? 0x222428 : 0xe2e8f0)
          trimMat.color.setHex(visualDark ? 0x3a3d45 : 0x94a3b8)
          jointMat.color.setHex(visualDark ? 0x16171a : 0x334155)

          const targetSmile = pointer.hovered ? 1 : 0
          smileProgress += (targetSmile - smileProgress) * 0.12

          const nScale = Math.max(0.001, 1 - smileProgress)
          neutralMouth.scale.set(nScale, nScale, nScale)
          const sScale = Math.max(0.001, smileProgress)
          smileMouth.scale.set(sScale, sScale, sScale)

          const blink = Math.sin(t * 2.1) > 0.985 ? 0.15 : 1
          const eyeHeight = (1 - smileProgress * 0.25) * blink
          const eyeWidth = 1 + smileProgress * 0.18
          leftEye.scale.set(eyeWidth, eyeHeight, 1)
          rightEye.scale.set(eyeWidth, eyeHeight, 1)

          const targetHeadY = pointer.x * 0.52
          const targetHeadX = -pointer.y * 0.34
          headGroup.rotation.y += (targetHeadY - headGroup.rotation.y) * 0.1
          headGroup.rotation.x += (targetHeadX - headGroup.rotation.x) * 0.1

          torsoGroup.rotation.y +=
            (pointer.x * 0.22 - torsoGroup.rotation.y) * 0.07
          robotRoot.position.y = Math.sin(t * 1.8) * 0.04

          const targetArmAngle = blastOffRef.current
            ? 2.85
            : smileProgress * (2.2 + Math.sin(t * 7.5) * 0.28)
          rightArm.rotation.z += (targetArmAngle - rightArm.rotation.z) * 0.18
          leftArm.rotation.z = blastOffRef.current
            ? -0.25
            : Math.sin(t * 1.8) * 0.05

          orbitItems.forEach((item, idx) => {
            const a = item.baseAngle + t * 0.48
            item.mesh.position.x = Math.cos(a) * 2.35
            item.mesh.position.z = Math.sin(a) * 2.35
            item.mesh.position.y = Math.sin(t * 2.4 + idx) * 0.14
            item.mesh.lookAt(camera.position)
          })

          renderer.render(scene, camera)
        }

        animate()
      } catch {
        setWebglError(true)
      }
    }

    let scriptLoadListener = null
    let existingScript = null

    if (window.THREE) {
      initThree()
    } else {
      existingScript = document.querySelector('script[data-threejs]')
      if (!existingScript) {
        const script = document.createElement('script')
        script.src =
          'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
        script.setAttribute('data-threejs', 'true')
        scriptLoadListener = () => initThree()
        script.addEventListener('load', scriptLoadListener)
        script.addEventListener('error', () => setWebglError(true))
        document.head.appendChild(script)
        existingScript = script
      } else {
        scriptLoadListener = () => initThree()
        existingScript.addEventListener('load', scriptLoadListener)
      }
    }

    return () => {
      isDisposed = true
      if (animationFrameId) cancelAnimationFrame(animationFrameId)
      if (resizeHandler) window.removeEventListener('resize', resizeHandler)
      if (existingScript && scriptLoadListener) {
        existingScript.removeEventListener('load', scriptLoadListener)
      }
      window.removeEventListener('mousemove', handlePointerMove)
      window.removeEventListener('touchmove', handlePointerMove)
      document.removeEventListener('mouseleave', handleDocumentLeave)
      container.removeEventListener('mouseenter', handlePointerEnter)
      container.removeEventListener('mouseleave', handlePointerLeave)
      container.removeEventListener('touchstart', handlePointerEnter)
      container.removeEventListener('touchend', handlePointerLeave)
      if (renderer) {
        try {
          renderer.dispose()
        } catch {}
      }
      if (container) container.innerHTML = ''
    }
  }, [compact])

  if (webglError) {
    return (
      <div
        className={
          compact
            ? 'relative w-full h-full overflow-hidden flex items-center justify-center'
            : 'relative w-full max-w-full overflow-hidden h-[300px] sm:h-[380px] lg:h-[440px] flex items-center justify-center'
        }
      >
        <div
          className={
            compact
              ? 'w-12 h-12 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-2xl shadow-lg'
              : 'w-40 h-40 rounded-3xl bg-[#2563EB]/10 border border-[#2563EB]/30 flex items-center justify-center text-6xl shadow-lg'
          }
        >
          🤖
        </div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className={
        compact
          ? 'relative w-full h-full overflow-hidden flex items-center justify-center cursor-pointer select-none'
          : 'relative w-full max-w-full overflow-hidden h-[300px] sm:h-[380px] lg:h-[440px] flex items-center justify-center cursor-pointer select-none'
      }
      aria-label="Interactive 3D ChattiAI Robot Assistant"
    />
  )
}
