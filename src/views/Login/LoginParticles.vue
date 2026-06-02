<template>
  <canvas ref="canvasRef" class="login-particles" aria-hidden="true"></canvas>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

const canvasRef = ref(null)

const CONNECTION_DISTANCE = 130
const MOUSE_RADIUS = 140

let rafId = 0
let particles = []
let width = 0
let height = 0
let ctx = null
let reducedMotion = false
const mouse = { x: null, y: null }

class Particle {
  constructor(w, h) {
    this.x = Math.random() * w
    this.y = Math.random() * h
    this.vx = (Math.random() - 0.5) * 0.5
    this.vy = (Math.random() - 0.5) * 0.5
    this.radius = Math.random() * 1.8 + 1
    this.opacity = Math.random() * 0.45 + 0.25
    this.color = Math.random() > 0.5 ? '15, 112, 231' : '10, 152, 249'
  }

  update(w, h) {
    this.x += this.vx
    this.y += this.vy

    if (this.x <= 0 || this.x >= w) this.vx *= -1
    if (this.y <= 0 || this.y >= h) this.vy *= -1

    this.x = Math.max(0, Math.min(w, this.x))
    this.y = Math.max(0, Math.min(h, this.y))
  }

  draw(context) {
    context.beginPath()
    context.arc(this.x, this.y, this.radius, 0, Math.PI * 2)
    context.fillStyle = `rgba(${this.color}, ${this.opacity})`
    context.fill()
  }
}

const getParticleCount = () => Math.min(90, Math.max(45, Math.floor((width * height) / 14000)))

const initParticles = () => {
  particles = Array.from({ length: getParticleCount() }, () => new Particle(width, height))
}

const resize = () => {
  const canvas = canvasRef.value
  if (!canvas) return

  const parent = canvas.parentElement
  width = parent?.clientWidth ?? window.innerWidth
  height = parent?.clientHeight ?? window.innerHeight

  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = width * dpr
  canvas.height = height * dpr
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`

  ctx = canvas.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  initParticles()
}

const drawConnections = () => {
  for (let i = 0; i < particles.length; i += 1) {
    for (let j = i + 1; j < particles.length; j += 1) {
      const dx = particles[i].x - particles[j].x
      const dy = particles[i].y - particles[j].y
      const dist = Math.hypot(dx, dy)

      if (dist < CONNECTION_DISTANCE) {
        const alpha = (1 - dist / CONNECTION_DISTANCE) * 0.22
        ctx.beginPath()
        ctx.strokeStyle = `rgba(15, 112, 231, ${alpha})`
        ctx.lineWidth = 1
        ctx.moveTo(particles[i].x, particles[i].y)
        ctx.lineTo(particles[j].x, particles[j].y)
        ctx.stroke()
      }
    }
  }
}

const applyMouseForce = () => {
  if (mouse.x === null || mouse.y === null) return

  particles.forEach((particle) => {
    const dx = particle.x - mouse.x
    const dy = particle.y - mouse.y
    const dist = Math.hypot(dx, dy)

    if (dist > 0 && dist < MOUSE_RADIUS) {
      const force = ((MOUSE_RADIUS - dist) / MOUSE_RADIUS) * 0.35
      particle.x += (dx / dist) * force
      particle.y += (dy / dist) * force
    }
  })
}

const animate = () => {
  if (!ctx) return

  ctx.clearRect(0, 0, width, height)

  if (!reducedMotion) {
    particles.forEach((particle) => {
      particle.update(width, height)
    })
    applyMouseForce()
  }

  particles.forEach((particle) => particle.draw(ctx))
  drawConnections()

  rafId = requestAnimationFrame(animate)
}

const onMouseMove = (event) => {
  const canvas = canvasRef.value
  if (!canvas) return

  const rect = canvas.getBoundingClientRect()
  mouse.x = event.clientX - rect.left
  mouse.y = event.clientY - rect.top
}

const onMouseLeave = () => {
  mouse.x = null
  mouse.y = null
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  resize()
  animate()
  window.addEventListener('resize', resize)
  window.addEventListener('mousemove', onMouseMove)
  window.addEventListener('mouseleave', onMouseLeave)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  window.removeEventListener('resize', resize)
  window.removeEventListener('mousemove', onMouseMove)
  window.removeEventListener('mouseleave', onMouseLeave)
})
</script>

<style scoped>
.login-particles {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
}
</style>
