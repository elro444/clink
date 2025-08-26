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
  constructor(pos, f, z, r, col) {
    this.animator = new Animator(pos, f, z, r);
    this.color = col || color(100, 200, 255);
    this.size = 50;
    this.isDragging = false;
  }

  update(dt, target) {
    if (this.isDragging) {
      this.animator.set(createVector(mouseX, mouseY));
    } else {
      this.animator.update(dt, target);
    }
  }

  getPos() {
    return this.animator.get();
  }

  draw() {
    let p = this.getPos();
    let fillColor = this.color;
    if (this.isDragging) {
      fillColor = lerpColor(this.color, color(0, 0, 0), 0.4);
    }
    fill(fillColor);
    noStroke();
    ellipse(p.x, p.y, this.size, this.size);
  }

  contains(mx, my) {
    let p = this.getPos();
    return dist(mx, my, p.x, p.y) < this.size / 2;
  }
}

let nodes = [];
let restLength = 100;
let numNodes = 5;

function setup() {
  createCanvas(windowWidth, windowHeight);

  for (let i = 0; i < numNodes; i++) {
    let pos = createVector(width / 2 + i * restLength, height / 2);
    let col = color(100 + i * 30, 200 - i * 20, 255 - i * 30);
    nodes.push(new Node(pos, 5.0, 0.6, 0.7, col));
  }
}

function draw() {
  background(240);
  let dt = deltaTime / 1000.0;

  // Step 1: initialize each node's target as its current pos
  let targets = nodes.map(n => n.getPos());

  // Step 2: accumulate bidirectional corrections
  for (let i = 0; i < nodes.length - 1; i++) {
    let p1 = nodes[i].getPos();
    let p2 = nodes[i + 1].getPos();

    let diff = p5.Vector.sub(p2, p1);
    let distVal = diff.mag();

    if (distVal > 0) {
      let error = restLength - distVal;
      let correction = diff.copy().normalize().mult(error * 0.5);

      targets[i].sub(correction);      // pull i toward p2
      targets[i + 1].add(correction);  // pull i+1 toward p1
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


  // Step 3: update animators toward their new targets
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].isDragging) {
      nodes[i].update(dt, createVector(mouseX, mouseY));
    } else {
      nodes[i].update(dt, targets[i]);
    }
  }

  // Draw links
  stroke(0, 150);
  for (let i = 0; i < nodes.length - 1; i++) {
    let p1 = nodes[i].getPos();
    let p2 = nodes[i + 1].getPos();
    line(p1.x, p1.y, p2.x, p2.y);
  }

  // Draw nodes
  for (let node of nodes) {
    node.draw();
  }
}


// --- Mouse interaction ---
function mousePressed() {
  for (let node of nodes) {
    if (node.contains(mouseX, mouseY)) {
      node.isDragging = true;
      break;
    }
  }
}

function mouseReleased() {
  for (let node of nodes) {
    node.isDragging = false;
  }
}
