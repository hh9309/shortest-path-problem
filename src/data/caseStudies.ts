import { CaseStudy } from '../types';

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'gps-navigation',
    name: '地图 GPS 导航网络',
    category: '城市交通与路径规划',
    description: '模拟华东核心城市高德/百度地图导航网络，结合里程 (km) 与预计用时 (min)，计算最优出行路线。',
    iconName: 'Navigation',
    defaultSource: 'N1', // 北京
    defaultTarget: 'N7', // 上海
    insights: [
      '利用 Dijkstra / SPFA 快速寻找耗时最短或距离最短的路段',
      '拥堵系数可改变边权，实时重新规划规避高延时道路',
      '现实地图导航多结合 A* 启发式算法加速大图检索'
    ],
    graph: {
      isDirected: true,
      nodes: [
        { id: 'N1', label: '北京', x: 120, y: 100, category: '北方枢纽' },
        { id: 'N2', label: '天津', x: 280, y: 100, category: '沿海节点' },
        { id: 'N3', label: '济南', x: 260, y: 220, category: '华中节点' },
        { id: 'N4', label: '郑州', x: 120, y: 320, category: '中原枢纽' },
        { id: 'N5', label: '南京', x: 420, y: 300, category: '华东枢纽' },
        { id: 'N6', label: '武汉', x: 260, y: 440, category: '长江枢纽' },
        { id: 'N7', label: '上海', x: 580, y: 320, category: '核心终点' },
        { id: 'N8', label: '杭州', x: 560, y: 460, category: '东南节点' }
      ],
      edges: [
        { id: 'e1', source: 'N1', target: 'N2', weight: 120, time: 90, cost: 50 },
        { id: 'e2', source: 'N1', target: 'N3', weight: 400, time: 240, cost: 180 },
        { id: 'e3', source: 'N1', target: 'N4', weight: 680, time: 360, cost: 300 },
        { id: 'e4', source: 'N2', target: 'N3', weight: 310, time: 190, cost: 140 },
        { id: 'e5', source: 'N3', target: 'N5', weight: 580, time: 330, cost: 260 },
        { id: 'e6', source: 'N4', target: 'N6', weight: 510, time: 300, cost: 220 },
        { id: 'e7', source: 'N4', target: 'N5', weight: 650, time: 370, cost: 280 },
        { id: 'e8', source: 'N5', target: 'N7', weight: 300, time: 160, cost: 120 },
        { id: 'e9', source: 'N5', target: 'N8', weight: 280, time: 180, cost: 110 },
        { id: 'e10', source: 'N6', target: 'N8', weight: 720, time: 420, cost: 310 },
        { id: 'e11', source: 'N8', target: 'N7', weight: 180, time: 110, cost: 80 },
        { id: 'e12', source: 'N3', target: 'N4', weight: 430, time: 250, cost: 190 }
      ]
    }
  },
  {
    id: 'ospf-routing',
    name: '网络 OSPF 路由器 Cost 优化',
    category: '计算机网络协议',
    description: '内部网关协议 OSPF 链路状态计算。链路 Cost = 参考带宽 (100Mbps) / 实际带宽。演示路由器转发拓扑。',
    iconName: 'Network',
    defaultSource: 'R1',
    defaultTarget: 'R6',
    insights: [
      'OSPF 默认使用 Dijkstra 算法计算无环最短路径树 (SPT)',
      '千兆/万兆光纤链路 Cost 极低 (Cost=1~5)，百兆铜线 Cost 较高 (Cost=10~100)',
      '当单条链路断开时，OSPF 会在数秒内通过 LSA 广播触发增量 Dijkstra 重算'
    ],
    graph: {
      isDirected: false,
      nodes: [
        { id: 'R1', label: '核心路由器 R1', x: 100, y: 220, category: 'Core' },
        { id: 'R2', label: '骨干路由器 R2', x: 260, y: 100, category: 'Backbone' },
        { id: 'R3', label: '骨干路由器 R3', x: 260, y: 340, category: 'Backbone' },
        { id: 'R4', label: '汇聚路由器 R4', x: 440, y: 100, category: 'Aggregation' },
        { id: 'R5', label: '汇聚路由器 R5', x: 440, y: 340, category: 'Aggregation' },
        { id: 'R6', label: '出口路由器 R6', x: 600, y: 220, category: 'Gateway' }
      ],
      edges: [
        { id: 'oe1', source: 'R1', target: 'R2', weight: 10, capacity: 1000 },
        { id: 'oe2', source: 'R1', target: 'R3', weight: 20, capacity: 500 },
        { id: 'oe3', source: 'R2', target: 'R4', weight: 5, capacity: 2000 },
        { id: 'oe4', source: 'R2', target: 'R3', weight: 15, capacity: 800 },
        { id: 'oe5', source: 'R3', target: 'R5', weight: 10, capacity: 1000 },
        { id: 'oe6', source: 'R4', target: 'R6', weight: 5, capacity: 2000 },
        { id: 'oe7', source: 'R5', target: 'R6', weight: 30, capacity: 300 },
        { id: 'oe8', source: 'R4', target: 'R5', weight: 8, capacity: 1200 }
      ]
    }
  },
  {
    id: 'supply-chain',
    name: '供应链多级物流接驳网络',
    category: '运筹与物流管理',
    description: '包含生产基地、多级分拨中心 (DC)、港口中转与终端零售店的多阶段配送成本网络。',
    iconName: 'Truck',
    defaultSource: 'F1',
    defaultTarget: 'S2',
    insights: [
      '节点包含处理时延，边权代表单位运费 (元/吨) 加上仓储接驳费',
      '多源多汇场景可通过增加虚拟源点和虚拟汇点转化为标准单源最短路问题',
      '网络卡口 (Bottleneck Edge) 决定了整条供应链的最高吞吐极限'
    ],
    graph: {
      isDirected: true,
      nodes: [
        { id: 'F1', label: '华南工厂 F1', x: 100, y: 160, category: 'Factory' },
        { id: 'F2', label: '华东工厂 F2', x: 100, y: 360, category: 'Factory' },
        { id: 'N_DC1', label: '广州 DC1', x: 280, y: 120, category: 'Distribution' },
        { id: 'N_DC2', label: '武汉 DC2', x: 280, y: 260, category: 'Distribution' },
        { id: 'N_DC3', label: '苏州 DC3', x: 280, y: 400, category: 'Distribution' },
        { id: 'P1', label: '宁波港口 P1', x: 460, y: 200, category: 'Port' },
        { id: 'P2', label: '上海港口 P2', x: 460, y: 360, category: 'Port' },
        { id: 'S1', label: '海外客户 S1', x: 640, y: 180, category: 'Store' },
        { id: 'S2', label: '华东门店 S2', x: 640, y: 380, category: 'Store' }
      ],
      edges: [
        { id: 'se1', source: 'F1', target: 'N_DC1', weight: 45, cost: 45 },
        { id: 'se2', source: 'F1', target: 'N_DC2', weight: 80, cost: 80 },
        { id: 'se3', source: 'F2', target: 'N_DC2', weight: 70, cost: 70 },
        { id: 'se4', source: 'F2', target: 'N_DC3', weight: 35, cost: 35 },
        { id: 'se5', source: 'N_DC1', target: 'P1', weight: 110, cost: 110 },
        { id: 'se6', source: 'N_DC2', target: 'P1', weight: 90, cost: 90 },
        { id: 'se7', source: 'N_DC2', target: 'P2', weight: 85, cost: 85 },
        { id: 'se8', source: 'N_DC3', target: 'P2', weight: 40, cost: 40 },
        { id: 'se9', source: 'P1', target: 'S1', weight: 220, cost: 220 },
        { id: 'se10', source: 'P2', target: 'S1', weight: 200, cost: 200 },
        { id: 'se11', source: 'P2', target: 'S2', weight: 60, cost: 60 },
        { id: 'se12', source: 'N_DC3', target: 'S2', weight: 50, cost: 50 }
      ]
    }
  },
  {
    id: 'game-astar',
    name: '游戏网格地图 A* 与启发式寻路',
    category: '游戏开发与人工智能',
    description: '模拟 2D 游戏关卡网格拓扑，比较无启发式 Dijkstra 与自带曼哈顿/欧氏距离启发函数 $h(n)$ 的搜索效率。',
    iconName: 'Gamepad2',
    defaultSource: 'G_Start',
    defaultTarget: 'G_End',
    insights: [
      'Dijkstra 是 $h(n)=0$ 时的特殊 A* 算法，盲目向四周辐射搜索',
      'A* 评估函数 $f(n) = g(n) + h(n)$，显著减少搜索空间节点数',
      '地形阻碍 (山地/沼泽) 可增加移动权重 $w(u,v)$'
    ],
    graph: {
      isDirected: false,
      nodes: [
        { id: 'G_Start', label: '起点 S (0,0)', x: 100, y: 150, category: 'Start' },
        { id: 'G_A', label: '空地 A (1,0)', x: 230, y: 100, category: 'Plain' },
        { id: 'G_B', label: '森林 B (1,1)', x: 230, y: 250, category: 'Forest' },
        { id: 'G_C', label: '沼泽 C (2,0)', x: 380, y: 100, category: 'Swamp' },
        { id: 'G_D', label: '丘陵 D (2,1)', x: 380, y: 250, category: 'Hills' },
        { id: 'G_E', label: '桥梁 E (3,0)', x: 520, y: 120, category: 'Bridge' },
        { id: 'G_End', label: '终点城堡 T (3,1)', x: 650, y: 200, category: 'Goal' }
      ],
      edges: [
        { id: 'ge1', source: 'G_Start', target: 'G_A', weight: 10 },
        { id: 'ge2', source: 'G_Start', target: 'G_B', weight: 25 }, // 森林消耗大
        { id: 'ge3', source: 'G_A', target: 'G_C', weight: 35 },     // 沼泽阻力大
        { id: 'ge4', source: 'G_A', target: 'G_B', weight: 15 },
        { id: 'ge5', source: 'G_B', target: 'G_D', weight: 12 },
        { id: 'ge6', source: 'G_C', target: 'G_E', weight: 10 },
        { id: 'ge7', source: 'G_D', target: 'G_E', weight: 18 },
        { id: 'ge8', source: 'G_E', target: 'G_End', weight: 8 }
      ]
    }
  },
  {
    id: 'emergency-rescue',
    name: '应急救援物资急配与避险网络',
    category: '应急救援与公共安全',
    description: '模拟洪涝灾害后从省应急储备中心至灾区安置点的紧急救援网络，避开受损阻断路段，求解黄金救援最短耗时路径。',
    iconName: 'ShieldAlert',
    defaultSource: 'R_HQ',
    defaultTarget: 'R_Zone3',
    insights: [
      '突发灾害救援争分夺秒，利用 Dijkstra / SPFA 极速定位时延最低路线',
      '部分道路受损导致路阻剧增 (Cost 飙升)，算法可自动绕行高风险管制路段',
      '动态更新边权重可模拟救灾队伍在复杂灾情下的即时路径重规划'
    ],
    graph: {
      isDirected: true,
      nodes: [
        { id: 'R_HQ', label: '应急总库 S', x: 100, y: 220, category: 'Hub' },
        { id: 'R_A', label: '前线指挥部 A', x: 260, y: 120, category: 'Command' },
        { id: 'R_B', label: '临时医疗站 B', x: 260, y: 320, category: 'Medical' },
        { id: 'R_C', label: '物资中转站 C', x: 420, y: 220, category: 'Relay' },
        { id: 'R_Zone1', label: '安置点 1', x: 420, y: 100, category: 'Refugee' },
        { id: 'R_Zone2', label: '安置点 2', x: 560, y: 320, category: 'Refugee' },
        { id: 'R_Zone3', label: '灾区核心 T (安置点3)', x: 700, y: 220, category: 'Refugee' }
      ],
      edges: [
        { id: 're1', source: 'R_HQ', target: 'R_A', weight: 15, time: 15, cost: 15 },
        { id: 're2', source: 'R_HQ', target: 'R_B', weight: 25, time: 25, cost: 25 },
        { id: 're3', source: 'R_A', target: 'R_C', weight: 10, time: 10, cost: 10 },
        { id: 're4', source: 'R_A', target: 'R_Zone1', weight: 30, time: 30, cost: 30 },
        { id: 're5', source: 'R_B', target: 'R_C', weight: 12, time: 12, cost: 12 },
        { id: 're6', source: 'R_B', target: 'R_Zone2', weight: 20, time: 20, cost: 20 },
        { id: 're7', source: 'R_C', target: 'R_Zone2', weight: 15, time: 15, cost: 15 },
        { id: 're8', source: 'R_C', target: 'R_Zone3', weight: 18, time: 18, cost: 18 },
        { id: 're9', source: 'R_Zone1', target: 'R_Zone3', weight: 22, time: 22, cost: 22 },
        { id: 're10', source: 'R_Zone2', target: 'R_Zone3', weight: 10, time: 10, cost: 10 }
      ]
    }
  },
  {
    id: 'telecom-latency',
    name: '通信数据中心光纤延时与容灾',
    category: '云计算与通信骨干网',
    description: '跨数据中心 (DC) 极低毫秒延时光纤网络。模拟主备链路、瓶颈带宽与故障切换。',
    iconName: 'Server',
    defaultSource: 'DC_BJ',
    defaultTarget: 'DC_SZ',
    insights: [
      '光纤传输延时约 5us/km，加上交换机路由转发延时',
      '通过 Floyd-Warshall 预计算全网全对 (All-Pairs) 最优路由矩阵',
      '对于高频交易与实时视频，毫秒级延时差异具有巨大商业价值'
    ],
    graph: {
      isDirected: true,
      nodes: [
        { id: 'DC_BJ', label: '北京 DC', x: 120, y: 120, category: 'Core DC' },
        { id: 'DC_TJ', label: '天津边缘节点', x: 280, y: 100, category: 'Edge' },
        { id: 'DC_QD', label: '青岛海缆站', x: 440, y: 160, category: 'Coastal' },
        { id: 'DC_NJ', label: '南京 DC', x: 300, y: 320, category: 'Core DC' },
        { id: 'DC_SH', label: '上海 DC', x: 500, y: 320, category: 'Core DC' },
        { id: 'DC_SZ', label: '深圳 DC', x: 620, y: 440, category: 'Core DC' }
      ],
      edges: [
        { id: 'te1', source: 'DC_BJ', target: 'DC_TJ', weight: 3, time: 3, capacity: 10000 },
        { id: 'te2', source: 'DC_BJ', target: 'DC_NJ', weight: 12, time: 12, capacity: 40000 },
        { id: 'te3', source: 'DC_TJ', target: 'DC_QD', weight: 6, time: 6, capacity: 10000 },
        { id: 'te4', source: 'DC_QD', target: 'DC_SH', weight: 8, time: 8, capacity: 100000 },
        { id: 'te5', source: 'DC_NJ', target: 'DC_SH', weight: 4, time: 4, capacity: 100000 },
        { id: 'te6', source: 'DC_SH', target: 'DC_SZ', weight: 15, time: 15, capacity: 40000 },
        { id: 'te7', source: 'DC_NJ', target: 'DC_SZ', weight: 18, time: 18, capacity: 20000 }
      ]
    }
  },
  {
    id: 'negative-weights-cycle',
    name: '负权边与负环 (Negative Cycle Test)',
    category: '算法测试与套利模型',
    description: '包含负权重 (Negative Weight) 与负权回路 (Negative Cycle) 的特定网络，测试 Bellman-Ford 与 SPFA 的松弛与告警能力。',
    iconName: 'AlertTriangle',
    defaultSource: 'S',
    defaultTarget: 'T',
    insights: [
      'Dijkstra 算法对负权边失效（贪心策略假定已结算节点距离单调不减）',
      'Bellman-Ford / SPFA 支持负权边，能循环检查 $|V|$ 次触发负环告警',
      '金融外汇三角套利 (Triangular Arbitrage) 可通过对汇率取负对数转化为负环检测'
    ],
    graph: {
      isDirected: true,
      nodes: [
        { id: 'S', label: '源点 S', x: 100, y: 220, category: 'Source' },
        { id: 'A', label: '节点 A', x: 260, y: 120, category: 'Node' },
        { id: 'B', label: '节点 B', x: 420, y: 120, category: 'CycleNode' },
        { id: 'C', label: '节点 C', x: 340, y: 320, category: 'CycleNode' },
        { id: 'T', label: '终点 T', x: 580, y: 220, category: 'Target' }
      ],
      edges: [
        { id: 'ne1', source: 'S', target: 'A', weight: 6 },
        { id: 'ne2', source: 'S', target: 'C', weight: 7 },
        { id: 'ne3', source: 'A', target: 'B', weight: 5 },
        { id: 'ne4', source: 'B', target: 'C', weight: -8 }, // 导致 B -> C -> A -> B 负环: 5 + (-8) + (-2) = -5
        { id: 'ne5', source: 'C', target: 'A', weight: -2 },
        { id: 'ne6', source: 'B', target: 'T', weight: 3 },
        { id: 'ne7', source: 'C', target: 'T', weight: 9 }
      ]
    }
  }
];
