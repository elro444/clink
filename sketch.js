class Animator {
  constructor(y0, f, z, r) {
    this.f = f;
    this.z = z;
    this.r = r;

    this.x = y0.copy();
    this.dx = createVector(0, 0);
    this.prev_y = y0.copy();
  }

  update(dt, y) {
    this.x.add(p5.Vector.mult(this.dx, dt));

    const pi = Math.PI;
    const k1 = this.z / (pi * this.f);
    const k2 = 1 / ((2 * pi * this.f) * (2 * pi * this.f));
    const k3 = this.r * this.z / (2 * pi * this.f);

    const dy = p5.Vector.sub(y, this.prev_y).div(dt);
    const a = p5.Vector.add(
      p5.Vector.add(y, p5.Vector.mult(dy, k3)),
      p5.Vector.mult(this.x, -1)
    ).add(p5.Vector.mult(this.dx, -k1)).div(k2);

    this.dx.add(p5.Vector.mult(a, dt));
    this.prev_y = y.copy();
  }

  get() {
    return this.x.copy();
  }

  set(pos) {
    this.x = pos.copy();
    this.dx.set(0, 0); // stop velocity when dragging
    this.prev_y = pos.copy();
  }
}

class Node {
  constructor(pos) {
    this.animator = new Animator(pos, 2.0, 0.8, 1.0);
    this.isDragging = false;
    this.links = []; // { node: Node, restLength: number }
  }

  update(dt, target) {
    if (this.isDragging) {
      this.animator.update(dt, createVector(mouseX, mouseY));
    } else {
      this.animator.update(dt, target);
    }
  }

  addLink(other, restLength) {
    this.links.push({ node: other, restLength });
  }

  getPos() {
    return this.animator.get();
  }

  drawEdges() {
    let pos = this.getPos();

    if (this.isDragging) {
      stroke("orange");
    }
    else {
      stroke("gray");
    }
    for (let link of this.links) {
      let otherPos = link.node.getPos();
      line(pos.x, pos.y, otherPos.x, otherPos.y);
    }
  }

  drawCircle() {
    let pos = this.getPos();

    fill(this.isDragging ? "orange" : "skyblue");
    noStroke();
    ellipse(pos.x, pos.y, 40, 40);
  }

  contains(mx, my) {
    let p = this.getPos();
    return dist(mx, my, p.x, p.y) < this.size / 2;
  }
}

let nodes = [];

function setup() {
  createCanvas(windowWidth, windowHeight);

  // Create nodes
  let a = new Node(createVector(width/2, height/2));
  let b = new Node(createVector(width/2 - 100, height/2));
  let c = new Node(createVector(width/2 + 100, height/2));
  let d = new Node(createVector(width/2, height/2 - 100));
  let e = new Node(createVector(width/2, height/2 + 100));
  let f = new Node(createVector(width/2 + 150, height/2 + 100));

  let a2 = new Node(createVector(width/2, height/2));
  let b2 = new Node(createVector(width/2 - 100, height/2));
  let c2 = new Node(createVector(width/2 + 100, height/2));
  let d2 = new Node(createVector(width/2, height/2 - 100));
  let e2 = new Node(createVector(width/2, height/2 + 100));
  let f2 = new Node(createVector(width/2 + 150, height/2 + 100));

  // Connect links
  a.addLink(b, 100);
  a.addLink(c, 80);
  a.addLink(d, 70);
  a.addLink(e, 130);

  d.addLink(f, 120);
  e.addLink(f, 120);

  f.addLink(f2, 50);

  a2.addLink(b2, 100);
  a2.addLink(c2, 100);
  a2.addLink(d2, 100);
  a2.addLink(e2, 100);
  d2.addLink(f2, 120);
  e2.addLink(f2, 120);

  nodes = [a, b, c, d, e, f, a2, b2, c2, d2, e2, f2];
}

function draw() {
  background(240);
  let dt = deltaTime / 1000.0;

  // --- Step 1: prepare targets
  let targets = nodes.map(n => n.getPos().copy());

  // --- Step 2: apply spring forces from links
  for (let node of nodes) {
    let pi = node.getPos();
    for (let link of node.links) {
      let pj = link.node.getPos();
      let diff = p5.Vector.sub(pj, pi);
      let dist = diff.mag();
      let lengthDiff = link.restLength - dist;
      let correction = diff.copy().normalize().mult(lengthDiff * 0.5);
      // push both ends
      targets[nodes.indexOf(node)].sub(correction);
      targets[nodes.indexOf(link.node)].add(correction);
    }
  }

  // Step 2.5: soft spacing force between all pairs
  let minDist = 70;
  let minDistSq = minDist * minDist;

  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      let pi = nodes[i].getPos();
      let pj = nodes[j].getPos();

      let diff = p5.Vector.sub(pj, pi);
      let dSq = diff.magSq();

      if (dSq > 0 && dSq < minDistSq) {
        let d = Math.sqrt(dSq);

        // Strength: stronger when closer, weaker near minDist
        let strength = (1 - d / minDist) * 0.2; // 0.2 = softness factor
        let correction = diff.copy().div(d).mult(strength * minDist);

        targets[i].sub(correction);
        targets[j].add(correction);
      }
    }
  }


  // --- Step 3: update animators
  for (let i = 0; i < nodes.length; i++) {
    nodes[i].update(dt, targets[i]);
  }

  // --- Draw all ---
  for (let node of nodes) {
    node.drawEdges();
  }
  for (let node of nodes) {
    node.drawCircle();
  }
}

function mousePressed() {
  for (let n of nodes) {
    let pos = n.getPos();
    if (dist(mouseX, mouseY, pos.x, pos.y) < 20) {
      n.isDragging = true;
    }
  }
}

function mouseReleased() {
  for (let n of nodes) {
    n.isDragging = false;
  }
}
