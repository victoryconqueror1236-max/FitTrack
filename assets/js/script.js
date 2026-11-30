(() => {
  const STORAGE_KEY = 'fitness-platform-demo-v1';
  const CALORIE_TARGET = 2200;
  const WEEKLY_WORKOUT_TARGET = 4;
  const COLORS = {
    cardio: '#f97316',
    strength: '#0f766e',
    calisthenics: '#7c3aed',
    protein: '#0f766e',
    carbs: '#f59e0b',
    fats: '#8b5cf6',
    primary: '#0f766e',
    muted: '#94a3b8'
  };
  const today = new Date();
  const dateInputValue = (date) => {
    const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return localDate.toISOString().slice(0, 10);
  };
  const dateOffset = (days) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - days);
    return dateInputValue(date);
  };
  const dateLabel = (value, options = { month: 'short', day: 'numeric' }) =>
    new Intl.DateTimeFormat(undefined, options).format(new Date(`${value}T12:00:00`));
  const makeId = () => window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  function makeDemoData() {
    const workouts = [];
    const nutrition = [];
    const weights = [];

    for (let daysAgo = 69; daysAgo >= 0; daysAgo -= 1) {
      const date = dateOffset(daysAgo);
      const dayInCycle = (69 - daysAgo) % 7;

      if ([0, 1, 3, 5].includes(dayInCycle) || (dayInCycle === 6 && daysAgo % 3 === 0)) {
        workouts.push({
          id: makeId(),
          date,
          cardio: [20, 25, 30, 35][(daysAgo + 1) % 4],
          strength: [35, 40, 45, 50][(daysAgo + 2) % 4],
          calisthenics: [0, 10, 15, 20][daysAgo % 4]
        });
      }

      nutrition.push({
        id: makeId(),
        date,
        protein: 90 + ((daysAgo * 7) % 55),
        carbs: 170 + ((daysAgo * 11) % 95),
        fats: 50 + ((daysAgo * 3) % 30),
        calories: 1850 + ((daysAgo * 37) % 650),
        water: Number((1.6 + ((daysAgo * 13) % 17) / 10).toFixed(1))
      });

      if (daysAgo % 7 === 0 || daysAgo === 69) {
        weights.push({
          id: makeId(),
          date,
          value: Number((74.2 - (69 - daysAgo) * 0.035 + Math.sin(daysAgo) * 0.35).toFixed(1))
        });
      }
    }

    return {
      workouts,
      nutrition,
      weights,
      goals: [
        { id: makeId(), name: 'Train at least 4 days per week', type: 'weekly', completed: true },
        { id: makeId(), name: 'Drink 2 litres of water each day', type: 'daily', completed: false },
        { id: makeId(), name: 'Record a weekly weigh-in', type: 'weekly', completed: false }
      ]
    };
  }

  function showMessage(message, isError = false) {
    document.querySelectorAll('.app-message').forEach((element) => {
      element.textContent = message;
      element.classList.toggle('is-error', isError);
      element.hidden = !message;
    });
  }

  function loadData() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) {
        const demo = makeDemoData();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
        return demo;
      }

      const data = JSON.parse(saved);
      if (!data || !Array.isArray(data.workouts) || !Array.isArray(data.nutrition) ||
          !Array.isArray(data.weights) || !Array.isArray(data.goals)) {
        throw new Error('Saved demo data has an unexpected format.');
      }
      return data;
    } catch (error) {
      showMessage(`Could not load saved demo data: ${error.message}`, true);
      return makeDemoData();
    }
  }

  let data = loadData();

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      showMessage('Saved on this device. This demo does not sync between devices.');
      return true;
    } catch (error) {
      showMessage(`Could not save your changes: ${error.message}`, true);
      return false;
    }
  }

  document.querySelectorAll('[data-today]').forEach((input) => {
    input.value = dateInputValue(today);
    input.max = dateInputValue(today);
  });

  const charts = new Map();
  function drawChart(canvasId, config) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    if (!window.Chart) {
      showMessage('Charts could not load. Check your internet connection and reload the page.', true);
      return;
    }
    charts.get(canvasId)?.destroy();
    charts.set(canvasId, new Chart(canvas, config));
  }

  function chartOptions(extra = {}) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { usePointStyle: true, padding: 18 } },
        tooltip: { mode: 'index', intersect: false }
      },
      ...extra
    };
  }

  function sortedByDate(entries) {
    return [...entries].sort((a, b) => a.date.localeCompare(b.date));
  }

  function aggregateDaily(entries, fields, days = 70) {
    const totals = new Map();
    for (let daysAgo = days - 1; daysAgo >= 0; daysAgo -= 1) {
      totals.set(dateOffset(daysAgo), Object.fromEntries(fields.map((field) => [field, 0])));
    }
    entries.forEach((entry) => {
      if (!totals.has(entry.date)) totals.set(entry.date, Object.fromEntries(fields.map((field) => [field, 0])));
      fields.forEach((field) => {
        totals.get(entry.date)[field] += Number(entry[field]) || 0;
      });
    });
    return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b));
  }

  function renderGymChart() {
    const dailyWorkouts = aggregateDaily(data.workouts, ['cardio', 'strength', 'calisthenics']);
    const dailyWeights = sortedByDate(data.weights);
    drawChart('gym-chart', {
      type: 'bar',
      data: {
        labels: dailyWorkouts.map(([date]) => dateLabel(date)),
        datasets: [
          { label: 'Cardio (min)', data: dailyWorkouts.map(([, values]) => values.cardio), backgroundColor: COLORS.cardio, stack: 'workout', yAxisID: 'minutes' },
          { label: 'Strength (min)', data: dailyWorkouts.map(([, values]) => values.strength), backgroundColor: COLORS.strength, stack: 'workout', yAxisID: 'minutes' },
          { label: 'Calisthenics (min)', data: dailyWorkouts.map(([, values]) => values.calisthenics), backgroundColor: COLORS.calisthenics, stack: 'workout', yAxisID: 'minutes' },
          { label: 'Weight (kg)', data: dailyWorkouts.map(([date]) => dailyWeights.find((entry) => entry.date === date)?.value ?? null), type: 'line', borderColor: '#dc2626', backgroundColor: '#dc2626', pointRadius: 2, spanGaps: true, yAxisID: 'weight' }
        ]
      },
      options: chartOptions({
        scales: {
          x: { stacked: true, ticks: { maxTicksLimit: 10 } },
          minutes: { type: 'linear', position: 'left', beginAtZero: true, title: { display: true, text: 'Workout minutes' }, stacked: true },
          weight: { type: 'linear', position: 'right', title: { display: true, text: 'Weight (kg)' }, grid: { drawOnChartArea: false } }
        }
      })
    });
  }

  function renderNutritionCharts() {
    const daily = aggregateDaily(data.nutrition, ['protein', 'carbs', 'fats', 'calories', 'water']);
    const latestNutritionDate = sortedByDate(data.nutrition).at(-1)?.date;
    const macroTotals = data.nutrition.filter((entry) => entry.date === latestNutritionDate).reduce((totals, entry) => {
      totals.protein += Number(entry.protein) || 0;
      totals.carbs += Number(entry.carbs) || 0;
      totals.fats += Number(entry.fats) || 0;
      return totals;
    }, { protein: 0, carbs: 0, fats: 0 });

    drawChart('nutrition-chart', {
      type: 'doughnut',
      data: {
        labels: ['Protein (g)', 'Carbs (g)', 'Fats (g)'],
        datasets: [{ data: [macroTotals.protein, macroTotals.carbs, macroTotals.fats], backgroundColor: [COLORS.protein, COLORS.carbs, COLORS.fats], borderWidth: 0 }]
      },
      options: chartOptions({ cutout: '58%' })
    });

    drawChart('calories-chart', {
      type: 'bar',
      data: {
        labels: daily.map(([date]) => dateLabel(date)),
        datasets: [
          { label: 'Calories (kcal)', data: daily.map(([, values]) => values.calories), backgroundColor: 'rgba(15, 118, 110, 0.68)', borderRadius: 4 },
          { label: `Target (${CALORIE_TARGET} kcal)`, data: daily.map(() => CALORIE_TARGET), type: 'line', borderColor: '#f97316', borderDash: [6, 5], pointRadius: 0, borderWidth: 2 }
        ]
      },
      options: chartOptions({ scales: { x: { ticks: { maxTicksLimit: 10 } }, y: { beginAtZero: true, title: { display: true, text: 'Calories (kcal)' } } } })
    });

    drawChart('water-chart', {
      type: 'line',
      data: {
        labels: daily.map(([date]) => dateLabel(date)),
        datasets: [{ label: 'Water (L)', data: daily.map(([, values]) => values.water), borderColor: '#0284c7', backgroundColor: 'rgba(2, 132, 199, 0.12)', fill: true, tension: 0.3, pointRadius: 1 }]
      },
      options: chartOptions({ scales: { x: { ticks: { maxTicksLimit: 10 } }, y: { beginAtZero: true, title: { display: true, text: 'Litres' } } } })
    });
  }

  function renderGoals() {
    const table = document.getElementById('goal-table');
    if (!table) return;
    table.replaceChildren();
    data.goals.forEach((goal) => {
      const row = document.createElement('tr');
      const name = document.createElement('th');
      name.scope = 'row';
      name.textContent = goal.name;
      const type = document.createElement('td');
      type.textContent = goal.type[0].toUpperCase() + goal.type.slice(1);
      const progressCell = document.createElement('td');
      const progress = document.createElement('div');
      progress.className = 'goal-progress';
      const progressBar = document.createElement('div');
      progressBar.className = 'goal-progress-bar';
      progressBar.style.width = goal.completed ? '100%' : '0%';
      progressBar.setAttribute('role', 'progressbar');
      progressBar.setAttribute('aria-valuenow', goal.completed ? '100' : '0');
      progressBar.setAttribute('aria-valuemin', '0');
      progressBar.setAttribute('aria-valuemax', '100');
      progress.append(progressBar);
      const percent = document.createElement('span');
      percent.textContent = goal.completed ? '100%' : '0%';
      progressCell.append(progress, percent);
      const statusCell = document.createElement('td');
      const label = document.createElement('label');
      label.className = 'goal-toggle';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = Boolean(goal.completed);
      checkbox.setAttribute('aria-label', `Mark ${goal.name} complete`);
      checkbox.addEventListener('change', () => {
        goal.completed = checkbox.checked;
        saveData();
        renderGoals();
        renderGoalCharts();
      });
      const status = document.createElement('span');
      status.textContent = goal.completed ? 'Complete' : 'In progress';
      label.append(checkbox, status);
      statusCell.append(label);
      row.append(name, type, progressCell, statusCell);
      table.append(row);
    });
    if (!data.goals.length) {
      const row = document.createElement('tr');
      const empty = document.createElement('td');
      empty.colSpan = 4;
      empty.className = 'empty-state';
      empty.textContent = 'No goals yet. Add one above to get started.';
      row.append(empty);
      table.append(row);
    }
  }

  function renderGoalCharts() {
    const completed = data.goals.filter((goal) => goal.completed).length;
    const incomplete = data.goals.length - completed;
    drawChart('goals-pie-chart', {
      type: 'doughnut',
      data: {
        labels: ['Complete', 'In progress'],
        datasets: [{ data: [completed, incomplete], backgroundColor: [COLORS.primary, '#e2e8f0'], borderWidth: 0 }]
      },
      options: chartOptions({ cutout: '58%' })
    });
    drawChart('goal-progress-chart', {
      type: 'bar',
      data: {
        labels: data.goals.map((goal) => goal.name),
        datasets: [{ label: 'Progress (%)', data: data.goals.map((goal) => goal.completed ? 100 : 0), backgroundColor: COLORS.primary, borderRadius: 5 }]
      },
      options: chartOptions({ indexAxis: 'y', scales: { x: { min: 0, max: 100, title: { display: true, text: 'Progress (%)' } } } })
    });
  }

  function renderGymForm() {
    const form = document.getElementById('gym-form');
    if (!form) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const entry = {
        id: makeId(),
        date: form.elements.date.value,
        cardio: Number(form.elements.cardio.value),
        strength: Number(form.elements.strength.value),
        calisthenics: Number(form.elements.calisthenics.value)
      };
      if (entry.cardio + entry.strength + entry.calisthenics <= 0) {
        showMessage('Enter at least one workout duration greater than zero.', true);
        return;
      }
      data.workouts.push(entry);
      if (form.elements.weight.value) {
        data.weights.push({ id: makeId(), date: entry.date, value: Number(form.elements.weight.value) });
      }
      if (saveData()) {
        renderGymChart();
        form.reset();
        form.elements.date.value = dateInputValue(today);
      }
    });
  }

  function renderNutritionForm() {
    const form = document.getElementById('nutrition-form');
    if (!form) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const entry = {
        id: makeId(),
        date: form.elements.date.value,
        protein: Number(form.elements.protein.value),
        carbs: Number(form.elements.carbs.value),
        fats: Number(form.elements.fats.value),
        calories: Number(form.elements.calories.value),
        water: Number(form.elements.water.value)
      };
      data.nutrition.push(entry);
      if (saveData()) {
        renderNutritionCharts();
        form.reset();
        form.elements.date.value = dateInputValue(today);
      }
    });
  }

  function renderGoalForm() {
    const form = document.getElementById('goal-form');
    if (!form) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      data.goals.push({ id: makeId(), name: form.elements.name.value.trim(), type: form.elements.type.value, completed: false });
      if (saveData()) {
        renderGoals();
        renderGoalCharts();
        form.reset();
      }
    });
  }

  function renderProgress() {
    const sortedWeights = sortedByDate(data.weights);
    const dailyWorkouts = aggregateDaily(data.workouts, ['cardio', 'strength', 'calisthenics']);
    drawChart('weight-line-chart', {
      type: 'line',
      data: {
        labels: sortedWeights.map((entry) => dateLabel(entry.date, { month: 'short', day: 'numeric', year: '2-digit' })),
        datasets: [{ label: 'Weight (kg)', data: sortedWeights.map((entry) => entry.value), borderColor: '#0f766e', backgroundColor: 'rgba(15, 118, 110, 0.12)', fill: true, tension: 0.25 }]
      },
      options: chartOptions({ scales: { y: { title: { display: true, text: 'Kilograms' } } } })
    });

    const weekly = [];
    for (let week = 9; week >= 0; week -= 1) {
      const start = week * 7;
      const days = dailyWorkouts.slice(Math.max(0, dailyWorkouts.length - start - 7), dailyWorkouts.length - start);
      const workoutDays = days.filter(([, values]) => values.cardio + values.strength + values.calisthenics > 0).length;
      const weekEndDate = days[days.length - 1]?.[0] || dateOffset(start);
      weekly.push({ label: dateLabel(weekEndDate), adherence: Math.round(Math.min(workoutDays / WEEKLY_WORKOUT_TARGET, 1) * 100) });
    }
    drawChart('adherence-chart', {
      type: 'bar',
      data: {
        labels: weekly.map((week) => week.label),
        datasets: [{ label: 'Weekly workout target met (%)', data: weekly.map((week) => week.adherence), backgroundColor: 'rgba(15, 118, 110, 0.75)', borderRadius: 4 }]
      },
      options: chartOptions({ scales: { y: { min: 0, max: 100, title: { display: true, text: 'Target adherence (%)' } } } })
    });

    const calendar = document.getElementById('streak-calendar');
    if (!calendar) return;
    calendar.replaceChildren();
    const workoutDates = new Set(data.workouts.map((entry) => entry.date));
    for (let daysAgo = 69; daysAgo >= 0; daysAgo -= 1) {
      const date = dateOffset(daysAgo);
      const day = document.createElement('span');
      day.className = `calendar-day${workoutDates.has(date) ? ' has-workout' : ''}`;
      day.title = `${dateLabel(date, { weekday: 'long', month: 'long', day: 'numeric' })}${workoutDates.has(date) ? ': workout logged' : ': no workout logged'}`;
      day.setAttribute('aria-label', day.title);
      calendar.append(day);
    }
    const streakLabel = document.getElementById('current-streak');
    if (streakLabel) {
      let streak = 0;
      for (let daysAgo = 0; daysAgo < 70 && workoutDates.has(dateOffset(daysAgo)); daysAgo += 1) streak += 1;
      streakLabel.textContent = `${streak} day${streak === 1 ? '' : 's'}`;
    }
  }

  document.getElementById('reset-demo')?.addEventListener('click', () => {
    if (!window.confirm('Reset all demo entries and goals on this device?')) return;
    try {
      data = makeDemoData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      location.reload();
    } catch (error) {
      showMessage(`Could not reset demo data: ${error.message}`, true);
    }
  });

  renderGoalForm();
  renderGoals();
  renderGoalCharts();
  renderGymForm();
  renderGymChart();
  renderNutritionForm();
  renderNutritionCharts();
  renderProgress();
})();
