import * as THREE from 'three'

// ============================================================
// 発呼・着呼 3D可視化プロトタイプ
// 操作：1 = 内→外通信 / 2 = 外→内通信 / Space = 一時停止
// ============================================================

// ---------- 基本設定 ----------
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x020610)
scene.fog = new THREE.Fog(0x020610, 12, 42)

const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
)
camera.position.set(0, 8, 16)
camera.lookAt(0, 0, 0)

const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.setPixelRatio(window.devicePixelRatio)
document.body.style.margin = '0'
document.body.style.overflow = 'hidden'
document.body.appendChild(renderer.domElement)

// ---------- ライト ----------
scene.add(new THREE.AmbientLight(0x7aa7ff, 0.35))

const keyLight = new THREE.DirectionalLight(0xffffff, 1.4)
keyLight.position.set(8, 10, 8)
scene.add(keyLight)

const blueLight = new THREE.PointLight(0x00aaff, 2.2, 25)
blueLight.position.set(6, 4, 3)
scene.add(blueLight)

const redLight = new THREE.PointLight(0xff2255, 2.2, 25)
redLight.position.set(-6, 4, 3)
scene.add(redLight)

// ---------- 共通マテリアル ----------
const matInternal = new THREE.MeshStandardMaterial({
  color: 0x0a4cff,
  emissive: 0x0033aa,
  emissiveIntensity: 0.8,
  metalness: 0.2,
  roughness: 0.3,
})

const matExternal = new THREE.MeshStandardMaterial({
  color: 0xff234f,
  emissive: 0xaa002a,
  emissiveIntensity: 0.8,
  metalness: 0.2,
  roughness: 0.3,
})

const matFirewall = new THREE.MeshStandardMaterial({
  color: 0x00ffaa,
  emissive: 0x00aa66,
  emissiveIntensity: 0.8,
  transparent: true,
  opacity: 0.28,
  side: THREE.DoubleSide,
})

const matPacketSafe = new THREE.MeshStandardMaterial({
  color: 0x00ffff,
  emissive: 0x00ffff,
  emissiveIntensity: 2.6,
})

const matPacketDanger = new THREE.MeshStandardMaterial({
  color: 0xff3355,
  emissive: 0xff0033,
  emissiveIntensity: 2.8,
})

// ---------- 床グリッド ----------
const grid = new THREE.GridHelper(22, 22, 0x0fffee, 0x123044)
grid.position.y = -1.6
scene.add(grid)

const floorGeo = new THREE.PlaneGeometry(24, 14)
const floorMat = new THREE.MeshStandardMaterial({
  color: 0x06111f,
  transparent: true,
  opacity: 0.55,
  side: THREE.DoubleSide,
})
const floor = new THREE.Mesh(floorGeo, floorMat)
floor.rotation.x = -Math.PI / 2
floor.position.y = -1.65
scene.add(floor)

// ---------- ラベル作成 ----------
function makeLabel(text: string, color = '#ffffff') {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128

  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  ctx.strokeStyle = color
  ctx.lineWidth = 4
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16)

  ctx.fillStyle = color
  ctx.font = 'bold 42px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
  })

  const sprite = new THREE.Sprite(material)
  sprite.scale.set(3.2, 0.8, 1)
  return sprite
}

// ---------- ノード作成 ----------
function createNode(
  label: string,
  position: THREE.Vector3,
  material: THREE.Material,
  labelColor: string
) {
  const group = new THREE.Group()
  group.position.copy(position)

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.25, 0.28, 48),
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.5,
      roughness: 0.25,
    })
  )
  base.position.y = -1.1
  group.add(base)

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.05, 1),
    material
  )
  group.add(core)

  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.025, 8, 96),
    material
  )
  ring1.rotation.x = Math.PI / 2
  group.add(ring1)

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.018, 8, 96),
    material
  )
  ring2.rotation.y = Math.PI / 2
  group.add(ring2)

  const labelSprite = makeLabel(label, labelColor)
  labelSprite.position.set(0, 2.2, 0)
  group.add(labelSprite)

  scene.add(group)
  return { group, core, ring1, ring2 }
}

const externalNode = createNode(
  '外部 / 攻撃者・C2',
  new THREE.Vector3(-6.2, 0, 0),
  matExternal,
  '#ff6680'
)

const internalNode = createNode(
  '内部 / 感染端末',
  new THREE.Vector3(6.2, 0, 0),
  matInternal,
  '#66aaff'
)

// ---------- ファイアウォール ----------
const firewall = new THREE.Group()
firewall.position.set(0, 0, 0)

const fwWall = new THREE.Mesh(
  new THREE.BoxGeometry(0.28, 4.2, 7.4),
  matFirewall
)
firewall.add(fwWall)

const fwFrameMat = new THREE.MeshStandardMaterial({
  color: 0x00ffaa,
  emissive: 0x00ffaa,
  emissiveIntensity: 1.5,
})

for (const y of [-2.2, 2.2]) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 7.8), fwFrameMat)
  bar.position.y = y
  firewall.add(bar)
}
for (const z of [-3.9, 3.9]) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.5, 0.08), fwFrameMat)
  bar.position.z = z
  firewall.add(bar)
}

const fwLabel = makeLabel('FIREWALL / NAT', '#00ffaa')
fwLabel.position.set(0, 3.1, 0)
firewall.add(fwLabel)

scene.add(firewall)

// ---------- 通信ライン ----------
function makeLine(start: THREE.Vector3, end: THREE.Vector3, color: number) {
  const points = [start, end]
  const geo = new THREE.BufferGeometry().setFromPoints(points)
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.28,
  })
  const line = new THREE.Line(geo, mat)
  scene.add(line)
  return line
}

makeLine(
  new THREE.Vector3(-6.2, 0, 0),
  new THREE.Vector3(6.2, 0, 0),
  0x00ffff
)

// ---------- パケット ----------
type Packet = {
  mesh: THREE.Mesh
  trail: THREE.Mesh[]
  t: number
  speed: number
  offsetZ: number
  offsetY: number
  dangerous: boolean
}

const packets: Packet[] = []

function createPacket(dangerous: boolean): Packet {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 24, 24),
    dangerous ? matPacketDanger : matPacketSafe
  )
  scene.add(mesh)

  const trail: THREE.Mesh[] = []
  for (let i = 0; i < 8; i++) {
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.08 - i * 0.006, 16, 16),
      new THREE.MeshStandardMaterial({
        color: dangerous ? 0xff3355 : 0x00ffff,
        emissive: dangerous ? 0xff0033 : 0x00ffff,
        emissiveIntensity: 1.8 - i * 0.12,
        transparent: true,
        opacity: 0.55 - i * 0.05,
      })
    )
    scene.add(dot)
    trail.push(dot)
  }

  return {
    mesh,
    trail,
    t: Math.random(),
    speed: 0.004 + Math.random() * 0.004,
    offsetZ: -2.2 + Math.random() * 4.4,
    offsetY: -0.15 + Math.random() * 1.1,
    dangerous,
  }
}

for (let i = 0; i < 18; i++) packets.push(createPacket(false))

// ---------- 状態 ----------
let mode: 'inside-out' | 'outside-in' = 'inside-out'
let paused = false

// ---------- HTML UI ----------
const ui = document.createElement('div')
ui.style.position = 'fixed'
ui.style.left = '18px'
ui.style.top = '18px'
ui.style.padding = '14px 18px'
ui.style.color = '#d9fbff'
ui.style.fontFamily = 'sans-serif'
ui.style.background = 'rgba(1, 8, 18, 0.72)'
ui.style.border = '1px solid rgba(0, 255, 255, 0.5)'
ui.style.boxShadow = '0 0 22px rgba(0, 255, 255, 0.22)'
ui.style.borderRadius = '12px'
ui.style.lineHeight = '1.55'
ui.innerHTML = `
  <div style="font-size:18px;font-weight:bold;">発呼・着呼 3D 可視化</div>
  <div id="modeText">MODE: 内→外通信 / C2通信成立</div>
  <div style="font-size:13px;opacity:.85;">1: 内→外　2: 外→内　Space: 停止</div>
`
document.body.appendChild(ui)

const modeText = document.getElementById('modeText')!

const alertBox = document.createElement('div')
alertBox.style.position = 'fixed'
alertBox.style.right = '18px'
alertBox.style.top = '18px'
alertBox.style.padding = '14px 18px'
alertBox.style.color = '#ffffff'
alertBox.style.fontFamily = 'sans-serif'
alertBox.style.background = 'rgba(70, 0, 20, 0.72)'
alertBox.style.border = '1px solid rgba(255, 60, 90, 0.8)'
alertBox.style.boxShadow = '0 0 26px rgba(255, 0, 60, 0.38)'
alertBox.style.borderRadius = '12px'
alertBox.style.display = 'none'
alertBox.innerHTML = `
  <div style="font-size:18px;font-weight:bold;">ALERT</div>
  <div>外→内の新規接続を遮断</div>
`
document.body.appendChild(alertBox)

// ---------- 操作 ----------
window.addEventListener('keydown', (e) => {
  if (e.key === '1') {
    mode = 'inside-out'
    modeText.textContent = 'MODE: 内→外通信 / C2通信成立'
    alertBox.style.display = 'none'
    packets.forEach((p) => {
      p.dangerous = false
      p.mesh.material = matPacketSafe
      p.t = Math.random()
    })
  }

  if (e.key === '2') {
    mode = 'outside-in'
    modeText.textContent = 'MODE: 外→内通信 / FW・NATで遮断'
    alertBox.style.display = 'block'
    packets.forEach((p) => {
      p.dangerous = true
      p.mesh.material = matPacketDanger
      p.t = Math.random()
    })
  }

  if (e.code === 'Space') {
    paused = !paused
  }
})

// ---------- 補助関数 ----------
function lerpVec(a: THREE.Vector3, b: THREE.Vector3, t: number) {
  return new THREE.Vector3(
    THREE.MathUtils.lerp(a.x, b.x, t),
    THREE.MathUtils.lerp(a.y, b.y, t),
    THREE.MathUtils.lerp(a.z, b.z, t)
  )
}

function updatePacket(packet: Packet) {
  if (!paused) packet.t += packet.speed
  if (packet.t > 1) packet.t = 0

  const start =
    mode === 'inside-out'
      ? new THREE.Vector3(6.2, packet.offsetY, packet.offsetZ)
      : new THREE.Vector3(-6.2, packet.offsetY, packet.offsetZ)

  const end =
    mode === 'inside-out'
      ? new THREE.Vector3(-6.2, packet.offsetY, packet.offsetZ)
      : new THREE.Vector3(0, packet.offsetY, packet.offsetZ)

  const pos = lerpVec(start, end, packet.t)
  pos.y += Math.sin(packet.t * Math.PI) * 0.65

  packet.mesh.position.copy(pos)

  if (mode === 'outside-in' && packet.t > 0.92) {
    packet.mesh.scale.setScalar(1.8 + Math.sin(Date.now() * 0.02) * 0.35)
  } else {
    packet.mesh.scale.setScalar(1)
  }

  for (let i = 0; i < packet.trail.length; i++) {
    const backT = Math.max(packet.t - i * 0.018, 0)
    const trailPos = lerpVec(start, end, backT)
    trailPos.y += Math.sin(backT * Math.PI) * 0.65
    packet.trail[i].position.copy(trailPos)
    packet.trail[i].visible = backT > 0
  }
}

// ---------- リサイズ ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})

// ---------- アニメーション ----------
const clock = new THREE.Clock()

function animate() {
  requestAnimationFrame(animate)

  const elapsed = clock.getElapsedTime()

  externalNode.core.rotation.y += 0.01
  internalNode.core.rotation.y -= 0.01

  externalNode.ring1.rotation.z += 0.012
  externalNode.ring2.rotation.x += 0.01
  internalNode.ring1.rotation.z -= 0.012
  internalNode.ring2.rotation.x -= 0.01

  firewall.rotation.y = Math.sin(elapsed * 0.7) * 0.035

  packets.forEach(updatePacket)

  camera.position.x = Math.sin(elapsed * 0.18) * 1.5
  camera.position.z = 16 + Math.cos(elapsed * 0.18) * 1.2
  camera.lookAt(0, 0, 0)

  renderer.render(scene, camera)
}

animate()