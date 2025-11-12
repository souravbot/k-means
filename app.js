// K-Means 2D Implementation
class KMeans2D {
  constructor() {
    this.points = [];
    this.centroids = [];
    this.assignments = [];
    this.k = 3;
    this.maxIter = 50;
    this.colors = ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dda0dd', '#98d8c8', '#f7dc6f', '#bb8fce', '#85c1e9'];
    this.isRunning = false;
    this.showSteps = false;
    this.shuffleInit = true;
    this.elbowData = [];

    this.initCanvas();
    this.initElbowCanvas();
    this.initControls();
  }

  initCanvas() {
    this.canvas = document.getElementById('plot');
    this.ctx = this.canvas.getContext('2d');
    this.canvas.width = 640;
    this.canvas.height = 480;

    // Mouse events
    let isDrawing = false;
    this.canvas.addEventListener('mousedown', (e) => {
      isDrawing = true;
      this.addPoint(e);
    });
    this.canvas.addEventListener('mousemove', (e) => {
      if (isDrawing) this.addPoint(e);
    });
    this.canvas.addEventListener('mouseup', () => isDrawing = false);
    this.canvas.addEventListener('mouseleave', () => isDrawing = false);

    this.draw();
  }

  initElbowCanvas() {
    this.elbowCanvas = document.getElementById('elbowCanvas');
    this.elbowCtx = this.elbowCanvas.getContext('2d');
  }

  initControls() {
    // Buttons
    document.getElementById('clear').addEventListener('click', () => this.clearPoints());
    document.getElementById('random').addEventListener('click', () => this.addRandomPoints(100));
    document.getElementById('run').addEventListener('click', () => this.runKMeans());
    document.getElementById('loadCSV').addEventListener('click', () => this.loadCSV());
    document.getElementById('exportCSV').addEventListener('click', () => this.exportCSV());
    document.getElementById('computeElbow').addEventListener('click', () => this.computeElbow());

    // Sliders and inputs
    document.getElementById('kRange').addEventListener('input', (e) => {
      this.k = parseInt(e.target.value);
      document.getElementById('kval').textContent = this.k;
    });

    document.getElementById('maxIter').addEventListener('input', (e) => {
      this.maxIter = parseInt(e.target.value);
    });

    document.getElementById('showSteps').addEventListener('change', (e) => {
      this.showSteps = e.target.checked;
    });

    document.getElementById('shuffleInit').addEventListener('change', (e) => {
      this.shuffleInit = e.target.checked;
    });
  }

  addPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    this.points.push([x, y]);
    this.draw();
  }

  clearPoints() {
    this.points = [];
    this.centroids = [];
    this.assignments = [];
    this.draw();
    this.log('Points cleared');
  }

  addRandomPoints(n) {
    for (let i = 0; i < n; i++) {
      const x = Math.random() * this.canvas.width;
      const y = Math.random() * this.canvas.height;
      this.points.push([x, y]);
    }
    this.draw();
    this.log(`Added ${n} random points`);
  }

  loadCSV() {
    const csv = document.getElementById('csvInput').value.trim();
    if (!csv) return;

    const lines = csv.split('\n');
    this.points = [];
    for (const line of lines) {
      const parts = line.split(',');
      if (parts.length >= 2) {
        const x = parseFloat(parts[0].trim());
        const y = parseFloat(parts[1].trim());
        if (!isNaN(x) && !isNaN(y)) {
          this.points.push([x, y]);
        }
      }
    }
    this.draw();
    this.log(`Loaded ${this.points.length} points from CSV`);
  }

  exportCSV() {
    if (this.assignments.length === 0) {
      this.log('No assignments to export. Run K-Means first.');
      return;
    }

    let csv = 'x,y,cluster\n';
    for (let i = 0; i < this.points.length; i++) {
      csv += `${this.points[i][0]},${this.points[i][1]},${this.assignments[i]}\n`;
    }

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kmeans_assignments.csv';
    a.click();
    URL.revokeObjectURL(url);
    this.log('Exported assignments to CSV');
  }

  distance(a, b) {
    return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);
  }

  initializeCentroids() {
    if (this.shuffleInit && this.points.length >= this.k) {
      this.centroids = [...this.points].sort(() => Math.random() - 0.5).slice(0, this.k);
    } else {
      this.centroids = [];
      for (let i = 0; i < this.k; i++) {
        this.centroids.push([
          Math.random() * this.canvas.width,
          Math.random() * this.canvas.height
        ]);
      }
    }
  }

  assignClusters() {
    this.assignments = [];
    for (const point of this.points) {
      let minDist = Infinity;
      let cluster = 0;
      for (let i = 0; i < this.centroids.length; i++) {
        const dist = this.distance(point, this.centroids[i]);
        if (dist < minDist) {
          minDist = dist;
          cluster = i;
        }
      }
      this.assignments.push(cluster);
    }
  }

  updateCentroids() {
    const newCentroids = Array.from({ length: this.k }, () => [0, 0]);
    const counts = Array(this.k).fill(0);

    for (let i = 0; i < this.points.length; i++) {
      const cluster = this.assignments[i];
      newCentroids[cluster][0] += this.points[i][0];
      newCentroids[cluster][1] += this.points[i][1];
      counts[cluster]++;
    }

    for (let i = 0; i < this.k; i++) {
      if (counts[i] > 0) {
        newCentroids[i][0] /= counts[i];
        newCentroids[i][1] /= counts[i];
      } else {
        // Keep old centroid if no points assigned
        newCentroids[i] = [...this.centroids[i]];
      }
    }

    // Check convergence
    let converged = true;
    for (let i = 0; i < this.k; i++) {
      if (this.distance(newCentroids[i], this.centroids[i]) > 1e-6) {
        converged = false;
        break;
      }
    }

    this.centroids = newCentroids;
    return converged;
  }

  async runKMeans() {
    if (this.points.length === 0) {
      this.log('No points to cluster. Add some points first.');
      return;
    }

    if (this.isRunning) return;
    this.isRunning = true;

    this.initializeCentroids();
    this.log(`Starting K-Means with k=${this.k}, maxIter=${this.maxIter}`);

    for (let iter = 0; iter < this.maxIter; iter++) {
      this.assignClusters();
      const converged = this.updateCentroids();

      this.log(`Iteration ${iter + 1}: ${this.centroids.length} centroids updated`);

      if (this.showSteps) {
        this.draw();
        await this.sleep(500); // Animation delay
      }

      if (converged) {
        this.log(`Converged after ${iter + 1} iterations`);
        break;
      }
    }

    this.draw();
    this.log('K-Means completed');
    this.isRunning = false;
  }

  async computeElbow() {
    if (this.points.length === 0) {
      this.log('No points to analyze. Add some points first.');
      return;
    }

    const maxK = parseInt(document.getElementById('elbowMaxK').value);
    const sseValues = [];

    this.log(`Computing elbow method for k=1 to ${maxK}`);

    for (let k = 1; k <= maxK; k++) {
      this.k = k;
      this.initializeCentroids();

      for (let iter = 0; iter < this.maxIter; iter++) {
        this.assignClusters();
        const converged = this.updateCentroids();
        if (converged) break;
      }

      // Calculate SSE
      let sse = 0;
      for (let i = 0; i < this.points.length; i++) {
        sse += this.distance(this.points[i], this.centroids[this.assignments[i]]) ** 2;
      }
      sseValues.push(sse);
    }

    this.elbowData = sseValues;

    // Display results
    let result = 'SSE values:\n';
    for (let i = 0; i < sseValues.length; i++) {
      result += `k=${i + 1}: ${sseValues[i].toFixed(2)}\n`;
    }
    result += '\nLook for the "elbow" where SSE decreases less rapidly.';
    document.getElementById('elbowResult').textContent = result;

    // Show and draw the elbow plot
    this.elbowCanvas.style.display = 'block';
    this.drawElbowPlot();

    this.log('Elbow method computed');
  }

  drawElbowPlot() {
    const ctx = this.elbowCtx;
    const canvas = this.elbowCanvas;
    const data = this.elbowData;

    if (data.length === 0) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Find min and max values
    const maxSSE = Math.max(...data);
    const minSSE = Math.min(...data);

    // Margins
    const margin = { top: 20, right: 20, bottom: 40, left: 60 };
    const plotWidth = canvas.width - margin.left - margin.right;
    const plotHeight = canvas.height - margin.top - margin.bottom;

    // Scale functions
    const xScale = (k) => margin.left + (k / data.length) * plotWidth;
    const yScale = (sse) => margin.top + ((maxSSE - sse) / (maxSSE - minSSE)) * plotHeight;

    // Draw axes
    ctx.strokeStyle = '#e6eef8';
    ctx.lineWidth = 1;

    // X-axis
    ctx.beginPath();
    ctx.moveTo(margin.left, canvas.height - margin.bottom);
    ctx.lineTo(canvas.width - margin.right, canvas.height - margin.bottom);
    ctx.stroke();

    // Y-axis
    ctx.beginPath();
    ctx.moveTo(margin.left, margin.top);
    ctx.lineTo(margin.left, canvas.height - margin.bottom);
    ctx.stroke();

    // X-axis labels
    ctx.fillStyle = '#e6eef8';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';
    for (let i = 0; i < data.length; i++) {
      const x = xScale(i + 1);
      ctx.fillText((i + 1).toString(), x, canvas.height - margin.bottom + 15);
    }

    // Y-axis labels
    ctx.textAlign = 'right';
    const yTicks = 5;
    for (let i = 0; i <= yTicks; i++) {
      const y = margin.top + (i / yTicks) * plotHeight;
      const value = maxSSE - (i / yTicks) * (maxSSE - minSSE);
      ctx.fillText(value.toFixed(0), margin.left - 10, y + 4);
    }

    // Axis titles
    ctx.textAlign = 'center';
    ctx.fillText('Number of Clusters (k)', canvas.width / 2, canvas.height - 5);
    ctx.save();
    ctx.translate(35, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Sum of Squared Errors (SSE)', 0, 0);
    ctx.restore();

    // Draw the line with gradient
    const gradient = ctx.createLinearGradient(0, margin.top, 0, canvas.height - margin.bottom);
    gradient.addColorStop(0, '#60a5fa');
    gradient.addColorStop(1, '#3b82f6');

    ctx.strokeStyle = gradient;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < data.length; i++) {
      const x = xScale(i + 1);
      const y = yScale(data[i]);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // Draw points with hover effect
    for (let i = 0; i < data.length; i++) {
      const x = xScale(i + 1);
      const y = yScale(data[i]);

      // Point shadow
      ctx.fillStyle = 'rgba(96, 165, 250, 0.3)';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, 2 * Math.PI);
      ctx.fill();

      // Point
      ctx.fillStyle = '#60a5fa';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      ctx.fill();

      // White center
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Highlight potential elbow point using perpendicular distance method
    if (data.length >= 3) {
      // Calculate the line from first to last point
      const x1 = 1, y1 = data[0];
      const x2 = data.length, y2 = data[data.length - 1];

      let bestK = 1;
      let maxDistance = 0;

      // Find point with maximum perpendicular distance to the line
      for (let i = 1; i < data.length - 1; i++) {
        const x0 = i + 1, y0 = data[i];

        // Perpendicular distance from point (x0,y0) to line (x1,y1)-(x2,y2)
        const numerator = Math.abs((y2 - y1) * x0 - (x2 - x1) * y0 + x2 * y1 - y2 * x1);
        const denominator = Math.sqrt((y2 - y1) ** 2 + (x2 - x1) ** 2);
        const distance = numerator / denominator;

        if (distance > maxDistance) {
          maxDistance = distance;
          bestK = i + 1;
        }
      }

      // Draw vertical line at suggested k
      const x = xScale(bestK);
      ctx.strokeStyle = '#f59e0b';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, margin.top);
      ctx.lineTo(x, canvas.height - margin.bottom);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label with background
      ctx.fillStyle = 'rgba(245, 158, 11, 0.9)';
      ctx.fillRect(x + 5, margin.top + 10, 80, 20);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(`Suggested k=${bestK}`, x + 10, margin.top + 23);
    }
  }

  draw() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw points
    for (let i = 0; i < this.points.length; i++) {
      this.ctx.beginPath();
      this.ctx.arc(this.points[i][0], this.points[i][1], 3, 0, 2 * Math.PI);

      if (this.assignments.length > i) {
        this.ctx.fillStyle = this.colors[this.assignments[i] % this.colors.length];
      } else {
        this.ctx.fillStyle = '#94a3b8';
      }
      this.ctx.fill();
    }

    // Draw centroids
    for (const centroid of this.centroids) {
      this.ctx.beginPath();
      this.ctx.arc(centroid[0], centroid[1], 8, 0, 2 * Math.PI);
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fill();
      this.ctx.strokeStyle = '#000000';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
    }
  }

  log(message) {
    const log = document.getElementById('log');
    const time = new Date().toLocaleTimeString();
    log.textContent += `[${time}] ${message}\n`;
    log.scrollTop = log.scrollHeight;
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Initialize the app
const kmeans = new KMeans2D();
