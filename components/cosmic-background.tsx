"use client"

import React, { useEffect, useRef } from "react"
import * as THREE from "three"

export function CosmicBackground() {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // --- Scene Setup ---
    const scene = new THREE.Scene()
    
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    )
    camera.position.z = 50

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(window.innerWidth, window.innerHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    container.appendChild(renderer.domElement)

    // --- Create Soft Radial Gradient Canvas Texture for Nebulas & Stars ---
    const createCircleTexture = (colorStr: string, blur: number = 0.5) => {
      const canvas = document.createElement("canvas")
      canvas.width = 128
      canvas.height = 128
      const ctx = canvas.getContext("2d")
      if (ctx) {
        const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
        grad.addColorStop(0, colorStr)
        grad.addColorStop(blur, colorStr.replace(/[\d.]+\)$/, "0.3)"))
        grad.addColorStop(1, "rgba(0, 0, 0, 0)")
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, 128, 128)
      }
      return new THREE.CanvasTexture(canvas)
    }

    const starTexture = createCircleTexture("rgba(255, 255, 255, 1)", 0.2)
    const cyanNebulaTexture = createCircleTexture("rgba(103, 232, 249, 0.12)", 0.5)
    const purpleNebulaTexture = createCircleTexture("rgba(168, 85, 247, 0.08)", 0.5)
    const pinkNebulaTexture = createCircleTexture("rgba(249, 115, 198, 0.08)", 0.5)

    // --- 1. Starfield (3,000+ Stars) ---
    const starCount = 3000
    const starGeometry = new THREE.BufferGeometry()
    const starPositions = new Float32Array(starCount * 3)
    const starColors = new Float32Array(starCount * 3)
    const starSizes = new Float32Array(starCount)

    // Color choices: white, cyan-tinted, purple-tinted
    const colors = [
      new THREE.Color("#ffffff"),
      new THREE.Color("#67e8f9"),
      new THREE.Color("#a855f7")
    ]

    for (let i = 0; i < starCount; i++) {
      // Position spread
      starPositions[i * 3] = (Math.random() - 0.5) * 400
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 400
      starPositions[i * 3 + 2] = (Math.random() - 0.5) * 400

      // Color variation
      const randomColor = colors[Math.floor(Math.random() * colors.length)]
      starColors[i * 3] = randomColor.r
      starColors[i * 3 + 1] = randomColor.g
      starColors[i * 3 + 2] = randomColor.b

      // Size variation: 0.5 to 3
      starSizes[i] = Math.random() * 2.5 + 0.5
    }

    starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3))
    starGeometry.setAttribute("color", new THREE.BufferAttribute(starColors, 3))

    const starMaterial = new THREE.PointsMaterial({
      size: 1.5,
      vertexColors: true,
      transparent: true,
      map: starTexture,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })

    const stars = new THREE.Points(starGeometry, starMaterial)
    scene.add(stars)

    // --- 2. Nebula Clouds (8 Sprite Planes) ---
    const nebulaCount = 8
    const nebulas: THREE.Sprite[] = []
    const textures = [cyanNebulaTexture, purpleNebulaTexture, pinkNebulaTexture]

    for (let i = 0; i < nebulaCount; i++) {
      const material = new THREE.SpriteMaterial({
        map: textures[i % textures.length],
        transparent: true,
        blending: THREE.AdditiveBlending,
        opacity: Math.random() * 0.1 + 0.05,
        depthWrite: false
      })
      
      const sprite = new THREE.Sprite(material)
      
      // Position nebulas widely in back
      sprite.position.set(
        (Math.random() - 0.5) * 150,
        (Math.random() - 0.5) * 150,
        -100 - Math.random() * 150
      )
      
      // Scale them large
      const size = Math.random() * 150 + 100
      sprite.scale.set(size, size, 1)
      
      scene.add(sprite)
      nebulas.push(sprite)
    }

    // --- 3. Parallax Effect with Mouse Move ---
    let targetX = 0
    let targetY = 0
    
    const handleMouseMove = (event: MouseEvent) => {
      targetX = (event.clientX - window.innerWidth / 2) * 0.05
      targetY = (event.clientY - window.innerHeight / 2) * 0.05
    }
    window.addEventListener("mousemove", handleMouseMove)

    // --- Animation Loop ---
    let frameId: number
    const clock = new THREE.Clock()

    const animate = () => {
      const elapsedTime = clock.getElapsedTime()

      // Smooth camera interpolation for parallax
      camera.position.x += (targetX - camera.position.x) * 0.05
      camera.position.y += (-targetY - camera.position.y) * 0.05
      camera.lookAt(scene.position)

      // Slow rotation for stars
      stars.rotation.y += 0.0001
      stars.rotation.x += 0.00005

      // Nebula slow drift & rotation
      nebulas.forEach((nebula, idx) => {
        // Rotate sprites slightly
        nebula.material.rotation = Math.sin(elapsedTime * 0.05 + idx) * 0.2
        // Gentle translation
        nebula.position.x += Math.sin(elapsedTime * 0.1 + idx) * 0.01
        nebula.position.y += Math.cos(elapsedTime * 0.1 + idx) * 0.01
      })

      renderer.render(scene, camera)
      frameId = requestAnimationFrame(animate)
    }
    animate()

    // --- Resize Handler ---
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight
      camera.updateProjectionMatrix()
      renderer.setSize(window.innerWidth, window.innerHeight)
    }
    window.addEventListener("resize", handleResize)

    // --- Cleanup ---
    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener("mousemove", handleMouseMove)
      window.removeEventListener("resize", handleResize)
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
      starGeometry.dispose()
      starMaterial.dispose()
      nebulas.forEach(n => {
        n.material.dispose()
      })
      renderer.dispose()
    }
  }, [])

  return (
    <div 
      ref={containerRef} 
      className="fixed inset-0 pointer-events-none z-0 bg-[#0a0a14]" 
      style={{ mixBlendMode: "screen" }} 
    />
  )
}
