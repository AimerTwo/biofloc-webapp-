export function createTemperatureChart() {
  return Highcharts.chart('chart-temperature', {
    chart: {
      type: 'line',
      zoomType: 'x'
    },
    title: {
      text: 'Temperature'
    },
    xAxis: {
      type: 'datetime',
      title: {
        text: 'Time'
      }
    },
    yAxis: {
      title: {
        text: 'Temperature (°C)'
      }
    },
    series: [{
      name: 'Temperature',
      data: []
    }]
  });
}

export function createPhChart() {
  return Highcharts.chart('chart-ph', {
    chart: {
      type: 'line',
      zoomType: 'x'
    },
    title: {
      text: 'pH'
    },
    xAxis: {
      type: 'datetime',
      title: {
        text: 'Time'
      }
    },
    yAxis: {
      title: {
        text: 'pH'
      },
      min: 0,
      max: 14
    },
    series: [{
      name: 'pH',
      data: [],
      color: '#7B2FFF'
    }]
  });
}

export function createTdsChart() {
  return Highcharts.chart('chart-tds', {
    chart: {
      type: 'line',
      zoomType: 'x'
    },
    title: {
      text: 'TDS'
    },
    xAxis: {
      type: 'datetime',
      title: {
        text: 'Time'
      }
    },
    yAxis: {
      title: {
        text: 'TDS (ppm)'
      }
    },
    series: [{
      name: 'TDS',
      data: [],
      color: '#B45309'
    }]
  });
}
