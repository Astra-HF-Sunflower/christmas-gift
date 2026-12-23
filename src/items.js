export function makeItems(THREE, art) {
  const std = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.55, ...o });
  const gold = std({ color: 0xd9bd7e, metalness: 0.9, roughness: 0.25, clearcoat: 0.6 });
  const wood = std({ color: 0x7c4527, roughness: 0.3, clearcoat: 1 });
  const red = std({ color: 0x96212d, roughness: 0.28, clearcoat: 0.8 });
  const green = std({ color: 0x2f5a45, roughness: 0.22, clearcoat: 1 });
  const cream = std({ color: 0xf3e6cb });
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const tex = (w, h, draw, src) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d');
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (draw) draw(x, w, h);
    if (src) { const i = new Image(); i.onload = () => { x.drawImage(i, 0, 0, w, h); t.needsUpdate = true; }; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" `).replace('width="100%"', '')); }
    return t;
  };
  const face = (g, w, h, map, z, back) => { const m = add(g, new THREE.PlaneGeometry(w, h), std({ map, transparent: true }), 0, 0, z); if (back) m.rotation.y = Math.PI; };
  const vertical = (mesh) => { mesh.rotation.x = Math.PI / 2; return mesh; };
  const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64);

  const paper = new THREE.Group();
  add(paper, new THREE.BoxGeometry(0.17, 0.23, 0.005), cream);
  face(paper, 0.17, 0.23, tex(680, 920, (x, w, h) => {
    x.fillStyle = '#fbf4e4'; x.fillRect(0, 0, w, h);
    x.lineWidth = 16;
    for (const [inset, color] of [[24, '#8f2f37'], [48, '#2f5a45'], [64, '#c5a565']]) { x.strokeStyle = color; x.strokeRect(inset, inset, w - 2 * inset, h - 2 * inset); x.lineWidth = inset < 40 ? 6 : 3; }
    x.fillStyle = '#7a2a28'; x.textAlign = 'center'; x.font = '92px "Great Vibes", cursive'; x.fillText('Dear Santa,', w / 2, 200);
    x.strokeStyle = '#cbb58a'; x.lineWidth = 3;
    for (let y = 290; y < 800; y += 68) { x.beginPath(); x.moveTo(110, y); x.lineTo(w - 110, y); x.stroke(); }
    x.font = '50px serif'; x.fillText('✦ ❄ ✦', w / 2, 850);
  }), 0.0031);

  const envelope = new THREE.Group();
  add(envelope, new THREE.BoxGeometry(0.24, 0.16, 0.009), cream);
  face(envelope, 0.24, 0.16, tex(720, 480, null, art.envelope(true)), 0.0051);
  face(envelope, 0.24, 0.16, tex(720, 480, null, art.envelope(false)), -0.0051, true);

  const stamp = new THREE.Group();
  const pic = new THREE.TextureLoader().load(art.stampURL);
  pic.colorSpace = THREE.SRGBColorSpace; pic.anisotropy = 8;
  face(stamp, 0.17, 0.136, pic, 0.002);
  face(stamp, 0.17, 0.136, tex(400, 320, (x, w, h) => { x.fillStyle = '#eee3c8'; x.fillRect(8, 8, w - 16, h - 16); }), -0.002, true);

  const wax = new THREE.Group();
  add(wax, new THREE.CapsuleGeometry(0.027, 0.15, 8, 40), red);
  for (const y of [-0.035, -0.015]) vertical(add(wax, new THREE.TorusGeometry(0.0285, 0.003, 12, 48), gold, 0, y));
  add(wax, new THREE.CylinderGeometry(0.0282, 0.0282, 0.016, 48), gold, 0, -0.025);
  add(wax, new THREE.CylinderGeometry(0.0025, 0.0025, 0.03, 8), cream, 0, 0.115);

  const ice = std({ color: 0xf0faff, emissive: 0x4d8fd0, emissiveIntensity: 0.55, roughness: 0.04, transmission: 0.8, thickness: 0.06, ior: 1.31, clearcoat: 1, envMapIntensity: 3.5, flatShading: true });
  const frost = std({ color: 0xffffff, roughness: 0.35, emissive: 0xc4e6ff });
  const silver = std({ color: 0xdfe6ee, metalness: 0.95, roughness: 0.18 });
  const flake = (g, r, y, flat) => {
    const f = new THREE.Group(); f.position.y = y; if (flat) f.rotation.x = -Math.PI / 2; g.add(f);
    for (let i = 0; i < 6; i++) {
      const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 3; f.add(arm);
      add(arm, new THREE.BoxGeometry(r * 0.07, r, r * 0.07), frost, 0, r / 2);
      for (const s of [-1, 1]) add(arm, new THREE.BoxGeometry(r * 0.05, r * 0.3, r * 0.05), frost, s * r * 0.09, r * 0.68).rotation.z = -s * 0.8;
    }
  };
  const seal = new THREE.Group();
  const facet = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 8);
  add(seal, facet([[0, 0.135], [0.034, 0.115], [0.048, 0.082], [0.032, 0.05], [0.015, 0.035], [0.019, -0.005], [0.014, -0.04], [0, -0.04]]), ice);
  flake(seal, 0.028, 0.085);
  const glow = new THREE.PointLight(0xbfe4ff, 0.35, 0.6);
  glow.position.y = 0.06;
  seal.add(glow);
  add(seal, lathe([[0, -0.036], [0.028, -0.04], [0.022, -0.052], [0.034, -0.062], [0, -0.064]]), silver);
  add(seal, lathe([[0, -0.062], [0.05, -0.064], [0.058, -0.074], [0.058, -0.096], [0.053, -0.1], [0, -0.1]]), ice);
  vertical(add(seal, new THREE.TorusGeometry(0.057, 0.0028, 12, 64), silver, 0, -0.072));
  flake(seal, 0.042, -0.101, true);
  for (let i = 0; i < 6; i++) add(seal, new THREE.OctahedronGeometry(0.007), silver, 0.058 * Math.cos(i * 1.047), -0.085, 0.058 * Math.sin(i * 1.047));

  const button = new THREE.Group();
  const enamel = std({ color: 0x1f2f63, roughness: 0.12, clearcoat: 1 });
  const pearl = std({ color: 0xfaf3e6, roughness: 0.18, clearcoat: 1, sheen: 1 });
  const dome = add(button, new THREE.SphereGeometry(0.066, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), enamel);
  dome.rotation.x = Math.PI / 2; dome.scale.y = 0.24;
  vertical(add(button, new THREE.CylinderGeometry(0.07, 0.07, 0.012, 64), gold, 0, 0, -0.006));
  add(button, new THREE.TorusGeometry(0.07, 0.007, 20, 96), gold);
  for (let i = 0; i < 28; i++) add(button, new THREE.SphereGeometry(0.0062, 16, 12), pearl, 0.058 * Math.cos(i * 0.2244), 0.058 * Math.sin(i * 0.2244), 0.009);
  const star = new THREE.Group(); star.position.z = 0.018; button.add(star);
  for (let i = 0; i < 6; i++) {
    const ray = add(star, new THREE.ConeGeometry(0.005, 0.032, 6), gold, -Math.sin(i * 1.047) * 0.028, Math.cos(i * 1.047) * 0.028);
    ray.rotation.z = i * 1.047;
  }
  for (const x of [-0.009, 0.009]) add(star, new THREE.CircleGeometry(0.0045, 20), std({ color: 0x0b1020 }), x, 0, 0.001);
  add(star, new THREE.CapsuleGeometry(0.0022, 0.018, 4, 10), cream, 0, 0, 0.004).rotation.z = Math.PI / 2;

  return [
    [paper, '信纸', '写给圣诞老人的信纸，把愿望和心里话写在这里。'],
    [envelope, '信封', '寄往芬兰北极圈的圣诞老人邮局。信要装在这里面。'],
    [stamp, '邮票', '北极邮政纪念邮票，贴在信封右上角。'],
    [wax, '火漆蜡', '融化后滴在封口，把心里话好好封起来。'],
    [seal, '印章', '像冰一样的印章。趁火漆还软时盖下去，留下雪花和 Clouding。'],
    [button, '纽扣', '这颗纽扣不寄走，和徽章一起送给你留着。'],
  ].map(([mesh, name, text]) => ({ mesh, name, text }));
}
