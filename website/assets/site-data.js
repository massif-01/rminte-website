window.RM_SOFT = {
  nav: [
    ['gallery', { zh: '图册', en: 'Gallery' }, { href: 'gallery/index.html' }],
    ['models', { zh: '模型', en: 'Models' }, { href: 'models/index.html' }],
    ['cartridge', { zh: '产品', en: 'Product' }],
    ['cases', { zh: '案例', en: 'Application cases' }, { href: 'cases/index.html' }],
    ['guides', { zh: '支持', en: 'Support' }, { href: 'guides/index.html' }],
    ['downloads', { zh: '下载', en: 'Downloads' }, { href: 'downloads/index.html' }],
    ['about', { zh: '我们', en: 'About' }, { href: 'about/index.html' }]
  ],
  metrics: [
    { value: '140W', label: { zh: '整机功耗', en: 'total power' } },
    { value: '64', label: { zh: '路峰值并发', en: 'peak sessions' } },
    { value: '7x24', label: { zh: '工业级运行', en: 'industrial runtime' } },
    { value: '27-284B', label: { zh: '模型参数规模', en: 'model scale' } }
  ],
  cartridgePillars: [
    {
      title: { zh: '拔卡即离场，机身不留痕', en: 'Unplug it. Nothing stays behind.' },
      text: {
        zh: '从单纯的模型权重，到完整的 Agent 应用、知识库与私有数据，装什么由你决定。需要绝对私密时，将它们全部留在卡内——拔卡离场，机身不留痕。',
        en: 'From model weights alone to complete agents, knowledge bases, and private data—you decide what lives on the card. Keep everything on it when privacy matters most: pull the card, and nothing stays behind.'
      }
    },
    {
      title: { zh: '卡机硬件绑定，他机不可读', en: 'Bound to your machine. Unreadable anywhere else.' },
      text: {
        zh: '首次插入本机激活后，存储卡即与机身内的独立安全芯片自动完成加密绑定。即便存储卡意外遗失或被他人取走，插入另一台 RM-01 或任何电脑都无法解密读取。',
        en: 'The moment a card is activated in your RM-01, it cryptographically binds to the dedicated security chip inside. Even if lost or taken, it cannot be decrypted on another RM-01—or any other computer.'
      }
    },
    {
      title: { zh: '一机多场景，也支持自行封装', en: 'One machine, many worlds—yours to build.' },
      text: {
        zh: '不同项目、不同成员各自持卡，同一台 RM-01 秒级切换，零环境冲突与数据串扰。既可直接启用交付的方案卡，也可自行封装专属卡。',
        en: 'Give every project or team member their own isolated card and switch in seconds, with zero environment conflicts. Use turnkey solution cards, or package and bind your own.'
      }
    }
  ],
  pillars: [
    {
      title: { zh: '一台系统，统管双机', en: 'One OS, two computers in concert' },
      text: {
        zh: '同步调度独立推理计算机与应用计算机，两套系统协同如一，无需改动现场供电、布线或搭建机房即可直接投入运行。',
        en: 'Orchestrates the dedicated inference computer and application computer as one unified system—ready to run on site with no rewiring, power upgrades, or server room.'
      }
    },
    {
      title: { zh: '声明式配置，清晰可溯', en: 'Declarative configuration, clear to trace' },
      text: {
        zh: '硬件接口、服务策略与系统行为均由 JSON 结构化声明定义，现场交付免改代码，每一项配置变更清晰可溯。',
        en: 'Pins, services, and system behavior are defined declaratively in JSON. Field deployment requires fewer code changes, and every configuration stays clear and traceable.'
      }
    },
    {
      title: { zh: '加密配置包，守住边界', en: 'Encrypted config packs, firm boundaries' },
      text: {
        zh: '模型、密钥与现场参数通过 ECDH、AES-256-GCM 加密与 ECDSA 签名校验下发，每一次交付都边界分明。',
        en: 'Models, keys, and site parameters ship inside config packs protected by ECDH, AES-256-GCM encryption, and ECDSA verification—establishing an uncompromising security boundary.'
      }
    },
    {
      title: { zh: '双通道 OTA，自动回滚', en: 'Dual-path OTA with automatic rollback' },
      text: {
        zh: '支持 HTTPS 与存储卡双通道升级，异常自动回退；WebUI、CLI 与 API 齐备，把重复运维交给规则引擎，人只管关键决策。',
        en: 'Update over HTTPS or removable storage with automatic rollback on fault. Manage via WebUI, CLI, or API while the rule engine handles routine operations.'
      }
    }
  ],
  teardownGroups: [
    { id: 1, range: '1–2', label: { zh: '双机计算核心', en: 'Dual compute cores' } },
    { id: 2, range: '3–4', label: { zh: '安全与板载互联', en: 'Security & interconnect' } },
    { id: 3, range: '5', label: { zh: '供电与封闭散热', en: 'Power & sealed cooling' } }
  ],
  teardownCallouts: [
    {
      num: '1',
      group: 1,
      id: 'app-computer',
      name: { zh: '应用计算机', en: 'Application computer' },
      summary: {
        zh: '独立 Intel x86 平台承载 Agent、工具调用与业务数据库，不抢占推理算力。',
        en: 'Dedicated Intel x86 computer for agents, tool calls, and databases—never competing with inference.'
      },
      anchors: [[51.5, 67.5]],
      label: [51.0, 76.5]
    },
    {
      num: '2',
      group: 1,
      id: 'inference-computer',
      name: { zh: '推理计算机', en: 'Inference computer' },
      summary: {
        zh: '独立 CUDA 算力与 32–128 GB 显存专心承载大模型与长上下文推理。',
        en: 'Dedicated CUDA compute with 32–128 GB VRAM focused purely on large models and long contexts.'
      },
      anchors: [[51.5, 50.5]],
      label: [10.0, 7.0]
    },
    {
      num: '3',
      group: 2,
      id: 'encryption-module',
      name: { zh: '硬件加密模组', en: 'Hardware encryption module' },
      summary: {
        zh: '独立 TPM 2.0 安全芯片在硬件层隔离私钥，支撑卡机绑定与资产防复制。',
        en: 'Dedicated TPM 2.0 security chip isolating private keys in hardware for card binding and asset protection.'
      },
      anchors: [[58.8, 37.5]],
      label: [18.0, 6.0]
    },
    {
      num: '4',
      group: 2,
      id: 'network-module',
      name: { zh: '板载网络模组', en: 'Onboard network module' },
      summary: {
        zh: '板载交换芯片、内部高速路由与 ESP32 + W5500 带外链路统一串联整机。',
        en: 'Onboard switch, internal routing, and ESP32 + W5500 out-of-band link uniting the whole system.'
      },
      anchors: [[57.8, 56.5]],
      label: [64.0, 73.5]
    },
    {
      num: '5',
      group: 3,
      id: 'power-thermal',
      name: { zh: '电源与热管理', en: 'Power and thermal system' },
      summary: {
        zh: '全封闭 Z 型风道、0.13 mm 超薄扇叶与精密供电时序，护航 7×24 静默满载。',
        en: 'Sealed Z-shaped air duct, 0.13 mm blades, and sequenced power delivery built for silent 24/7 loads.'
      },
      anchors: [[30.5, 56.0], [45.5, 68.5]],
      label: [2.0, 14.0]
    }
  ],
  specs: {
    tiers: [
      {
        name: 'Core',
        highlight: false,
        tagline: { zh: '单模型入口 · 前端处理节点', en: 'Single-model entry · Front-end pipeline node' },
        vram: '32',
        compute: { zh: '275 TOPS INT8 稠密', en: '275 TOPS INT8 dense' },
        inferenceWorkloads: [
          { zh: 'Inkling 2 Mini、Qwen3.8-27B 等 24B–27B 级主力模型', en: '24B–27B workhorse models such as Inkling 2 Mini and Qwen3.8-27B' },
          { zh: '或 ASR + TTS + OCR 搭配轻量模型，作为数据链前端实时处理节点', en: 'Or ASR + TTS + OCR with a compact model for real-time front-end data processing' }
        ],
        appCpu: { zh: 'Intel x86 · 4 核 4 线程', en: 'Intel x86 · 4 cores, 4 threads' },
        appRam: { zh: '16 GB 内存', en: '16 GB memory' },
        appWorkloads: {
          zh: '轻量 Agent 服务、数据采集清洗管线、轻量 Web 界面与接口转发。',
          en: 'Lightweight agent services, data ingestion pipelines, lean web interfaces, and API gateways.'
        }
      },
      {
        name: 'Plus',
        highlight: false,
        tagline: { zh: '多模型办公套组 · 桌面主力', en: 'Multi-model office suite · Desktop workhorse' },
        vram: '64',
        compute: { zh: '275 TOPS INT8 稠密', en: '275 TOPS INT8 dense' },
        inferenceWorkloads: [
          { zh: 'Inkling 2 Mini / Qwen3.8-27B + OCR / ASR / TTS + Embedding / Reranker 完整办公套组', en: 'Inkling 2 Mini or Qwen3.8-27B paired with OCR, ASR, TTS, Embedding, and Reranker as a full office suite' },
          { zh: '或 Nemotron 3.5 Bolt (74B)、Qwen3.8-Flash-Next 等中大型主力模型', en: 'Or larger single models such as Nemotron 3.5 Bolt (74B) and Qwen3.8-Flash-Next' }
        ],
        appCpu: { zh: 'Intel x86 · 8 核 8 线程', en: 'Intel x86 · 8 cores, 8 threads' },
        appRam: { zh: '16–32 GB 内存', en: '16–32 GB memory' },
        appWorkloads: {
          zh: '本地 RAG 向量知识库、多工具调用 Agent、业务数据库与代码执行环境。',
          en: 'Local RAG vector stores, multi-tool agents, business databases, and code execution sandboxes.'
        }
      },
      {
        name: 'Pro',
        highlight: true,
        tagline: { zh: '原生 FP4 加速 · 高并发主力', en: 'Native FP4 acceleration · High-concurrency workhorse' },
        vram: '64',
        compute: { zh: '1200 TFLOPS FP4 稀疏', en: '1200 TFLOPS FP4 sparse' },
        inferenceWorkloads: [
          { zh: '承载同等 64 GB 完整办公套组，或 Nemotron 3.5 Bolt (74B) 等中大型模型', en: 'Runs the same full 64 GB office suite or 70B-class models such as Nemotron 3.5 Bolt (74B)' },
          { zh: '原生 FP4 算力大幅压低首字延迟，面向多路并发与高频 Agent 推理循环', en: 'Native FP4 throughput slashes latency for multi-user concurrency and rapid agent loops' }
        ],
        appCpu: { zh: 'Intel x86 · 8 核 8 线程', en: 'Intel x86 · 8 cores, 8 threads' },
        appRam: { zh: '16–32 GB 内存', en: '16–32 GB memory' },
        appWorkloads: {
          zh: '多用户并发业务后台、高频自动化规则引擎与复杂多步 Agent 工作流。',
          en: 'Multi-user business backends, high-frequency automation engines, and complex multi-step agent workflows.'
        }
      },
      {
        name: 'Prime',
        highlight: true,
        tagline: { zh: '大型模型与多模态全能旗舰', en: 'Large-model & multimodal flagship' },
        vram: '128',
        compute: { zh: '2070 TFLOPS FP4 稀疏', en: '2070 TFLOPS FP4 sparse' },
        inferenceWorkloads: [
          { zh: 'DeepSeek-V4-Flash (284B)、Qwen3.8-Flash-Next 等 120B–284B 级旗舰模型（最高 64 路并发）', en: '120B–284B flagship models such as DeepSeek-V4-Flash (284B) and Qwen3.8-Flash-Next (up to 64 peak sessions)' },
          { zh: '或同时搭载语言、语音、检索与图像 / 视频生成全套多模态模型', en: 'Or simultaneous language, voice, retrieval, and image/video generation pipelines' }
        ],
        appCpu: { zh: 'Intel x86 · 8 核 8 线程', en: 'Intel x86 · 8 cores, 8 threads' },
        appRam: { zh: '16–32 GB 内存', en: '16–32 GB memory' },
        appWorkloads: {
          zh: '企业级多 Agent 编排、大规模知识库检索与高并发多终端业务网关。',
          en: 'Enterprise multi-agent orchestration, large-scale knowledge retrieval, and high-concurrency multi-device gateways.'
        }
      }
    ],
    standards: [
      {
        title: { zh: '物理独立双计算机', en: 'Two physically independent computers' },
        text: {
          zh: 'Intel x86 应用计算机与 CUDA 推理计算机物理隔离，工具调用与数据库读写绝不抢占推理算力。',
          en: 'An Intel x86 application computer and a CUDA inference computer stay physically separate—so tool calls and databases never steal compute from inference.'
        }
      },
      {
        title: { zh: 'CFexpress 物理换卡与卡机绑定', en: 'Removable CFexpress cards, bound to hardware' },
        text: {
          zh: '模型与私有数据封存于存储卡，首次激活自动与本机安全芯片绑定，拔卡即离场、他机不可读。',
          en: 'Models and private data live on removable cards that bind to your machine’s security chip on first activation—pull the card to go offline, unreadable anywhere else.'
        }
      },
      {
        title: { zh: '独立带外管理与 TianshanOS', en: 'Out-of-band management & TianshanOS' },
        text: {
          zh: 'ESP32 + W5500 独立硬件带外链路，预装 TianshanOS，异常可观测、OTA 自动回滚。',
          en: 'Dedicated ESP32 + W5500 hardware out-of-band link running TianshanOS, with live observability and automatic OTA rollback.'
        }
      },
      {
        title: { zh: 'EricLake 封闭防尘 + TTI', en: 'EricLake dust-sealed cooling & TTI' },
        text: {
          zh: '0.13 mm 超薄叶片与全封闭 Z 型风道隔绝粉尘，神经网络提前 90 秒预测温升，无机房 7×24 运行。',
          en: '0.13 mm blades and a sealed Z-shaped duct keep dust out while neural thermal control anticipates heat 90 seconds ahead for 24/7 operation without a server room.'
        }
      },
      {
        title: { zh: '硬件级资产安全边界', en: 'Hardware-level asset boundary' },
        text: {
          zh: '独立 TPM 2.0 硬件隔离私钥，配合加密配置包，严防模型、知识库与业务代码非法导出。',
          en: 'Dedicated TPM 2.0 hardware isolates private keys alongside encrypted config packs, protecting models, knowledge bases, and business code from unauthorized export.'
        }
      },
      {
        title: { zh: '桌面级极简接入', en: 'Effortless desktop deployment' },
        text: {
          zh: '6063 铝合金一体机身，一根 USB-C 供电、一根网线入网，手边多终端随时直连本地算力。',
          en: 'Machined 6063 aluminum chassis: one USB-C power cable, one network cable, and every device on your desk connects straight to local compute.'
        }
      }
    ]
  },
  engine: [
    {
      title: { zh: '沿用熟悉生态，省去重复适配', en: 'Familiar ecosystem, zero rework' },
      text: { zh: '定制 vLLM 延续 Hugging Face 生态，以自研内核提速推理；C++ 及 Rust 专用引擎则紧贴模型架构与硬件特性，重构权重加载、算子与运行时。两条路线均支持 RMQ 模型，并兼容 OpenAI 及 Anthropic Messages 等主流接口，省去繁琐的迁移与适配。', en: 'Custom vLLM preserves the Hugging Face ecosystem and accelerates inference with our own kernels, while our dedicated C++ and Rust engines tailor weight loading, operators, and runtime directly to model architectures and hardware. Both paths support RMQ models and expose OpenAI- and Anthropic Messages-compatible APIs, avoiding tedious migration work.' }
    },
    {
      title: { zh: '更长上下文，更高并发度', en: 'Longer contexts. Higher concurrency.' },
      text: { zh: '分页 KV Cache 与递归状态管理共同承接长文记忆，前缀缓存复用已有计算；专用引擎更通过内存与 SSD 分层存储继续拉长上下文。配合批量输入与连续批处理，大幅减少权重重复读取，让长文档分析、多轮交互与并发请求并行不抢路。', en: 'Paged KV Cache and recurrent-state management preserve long-context memory, while prefix caching reuses prior computation. Our dedicated engines extend context capacity further with memory-SSD tiering. Paired with batched input processing and continuous batching, they cut repeated weight reads so document analysis, multi-turn dialogue, and concurrent requests run side by side without contention.' }
    },
    {
      title: { zh: '从推理出发，倒推整机设计', en: 'Designed from inference out' },
      text: { zh: '主板与推理引擎从底层协同设计，围绕 GPU 算力、内存带宽与缓存结构重排计算与访存路径。投影合并、算子融合与专家归组削减数据搬运开销；MTP 与批量解码各司其职，兼顾单路高速生成与多路并发吞吐，把纸面规格真正转化为推理效率。', en: 'The motherboard and inference engine are co-designed around GPU compute, memory bandwidth, and cache hierarchy. Merged projections, operator fusion, and expert grouping cut data movement. MTP and batched decoding work in tandem for fast single-stream generation and high-concurrency throughput, turning hardware specs into real inference speed.' }
    }
  ],
  ui: {
    zh: {
      langToggle: 'EN',
      mobileMenu: '菜单',
      closeMenu: '关闭',
      heroTitle: 'RM-01\n让 AI 在本地，\n为你工作',
      heroLead: 'RM-01 将独立的推理计算机与应用计算机融于一体，让智能扎根业务现场，持续运转、交付结果。',
      exploreSpecs: '探索型号规格',
      scroll: '继续向下',
      specsTitle: '四档配置，同一套整机标准',
      specsKicker: 'RM-01 · 型号与规格',
      specsClose: '关闭规格窗口',
      specsInferenceLabel: '独立推理计算机',
      specsInferenceTasksLabel: '推理侧典型模型与场景',
      specsAppLabel: '独立应用计算机',
      specsAppTasksLabel: '应用侧适合承载',
      specsFootnote: '全系两台独立计算机均标配高速 NVMe 存储（容量按需选配），统一采用 USB-C PD 3.1 单线供电。',
      specsStandardsTitle: '全系标配 · 整机架构标准',
      cartridgeTitle: '换一张卡，切换一套 AI',
      cartridgeLead: '你的模型、业务应用与私有数据，全部封存于这张可更换的存储卡中。插入 RM-01，它即刻运转；拔出它，你的隐私便离开机器，牢牢握在你自己手里。',
      agentTitle: '连接电源\n接入世界',
      agentLead: '一根线供电，一根线入网。无需改造供电或搭建机房，智能眼镜、电脑、路由器、手机与平板，都是通往本地 AI 的入口。手边熟悉的设备，随时接通身旁的专属算力。',
      productTitle: 'TianshanOS，令整机运转如一',
      systemDemoTitle: 'TianshanOS 界面演示',
      productLead: '微缩超算需要一套真正好用的操作系统。TianshanOS 统一统筹机身内部的推理计算机、应用计算机与存储资源，把原本复杂的底层运维化繁为简，开箱即可投入现场运行。',
      systemDemoAction: '查看界面演示',
      systemSpotlight: '技术报道：获 WIZnet Makers 专题推荐，解析 RM-01 基于 W5500 的带外管理架构',
      ledIntro: '绒光玻璃之下，藏着一面可编程点阵屏',
      ledTitle: '一面点阵，\n让算力有表情',
      ledLead: '藏于绒光肤感玻璃之下的可编程点阵 LED 屏，既是运行状态的静默指示，也是属于你桌面的个性画布。无需额外屏幕，工作负载、系统脉动或自定义像素动画，抬眼即见。',
      ledToolAction: '打开灯板像素工具',
      filmTitle: '机身展开，协作可见',
      filmLead: '方寸机身之内，独立的推理计算机、应用计算机与加密、网络、散热模组各安其位。随结构层层舒展，整套本地 AI 系统的精密构型一目了然。',
      thermalTitle: 'EricLake\n封闭式热管理系统',
      thermalLead: 'EricLake 集特制超薄叶片、定制电机与 Z 型独立风道于一身，迅速导出高并发负载下的积热。风道历经多轮流体仿真调校，全封闭结构把灰尘挡在核心器件之外。既扛得住满载冲刺，也经得起日复一日的静默运转。',
      thermalDetailCaption: '超高速射出成型叶片，撑起全天候稳定散热',
      ttiTitle: '热将起，\n风先知',
      ttiText1: '推理不止，散热不停。TTI 经由 TTO 实时观测热状态，以神经网络预测未来 90 秒的功率变化，提前推演 15、45、90 秒后的温度走势。它不只盯着眼前的温度，更记得热量是怎样一步步积蓄起来的。热未起，风量已先就位；热渐稳，转速自然回落，少了骤起骤落的躁动。',
      ttiText2: '模型基于真实设备的运行数据训练。面对无法预知的突发负载，基础温控曲线、配置上限与独立保护机制始终托底。',
      ttiNow: '现在',
      ttiLead: '提前',
      ttiTemp: '温度',
      ttiAirflow: '风量',
      ttiNetwork: '神经网络',
      ttiObserve: '观测',
      ttiPredict: '预测',
      ttiRegulate: '调节',
      ttiCool: '散热',
      engineTitle: '自研推理引擎，\n让每份算力承载更多',
      engineLead: '稳固的硬件与散热撑住了全天候满载，自研推理引擎则针对本机特性深度压榨算力与显存效率——为更大模型、更长上下文与更高并发，腾出真正可用的空间。',
      egL0P3T: '模型与接口',
      egL0P3S: 'Hugging Face · OpenAI / Anthropic 兼容',
      egL0P2T: 'RMinte 推理层',
      egL0P2S: '定制 vLLM · C++ / Rust 引擎',
      egL0P1T: 'NVIDIA CUDA',
      egL0P1S: '计算平台',
      egL1P3T: '并发请求',
      egL1P3S: '连续批处理',
      egL1P2T: '分页 KV Cache',
      egL1P2S: '前缀复用 · 递归状态',
      egL1P1T: '显存 / 内存',
      egL1P1S: '上下文容量',
      egL1P0T: 'SSD',
      egL1P0S: '分层扩展上下文',
      egL2P3T: '模型',
      egL2P3S: '投影合并 · 算子融合',
      egL2P2T: '融合算子',
      egL2P2S: '减少数据搬运',
      egL2P1T: 'GPU 算力',
      egL2P1S: '带宽与缓存',
      egAria0: '推理软件与 CUDA 的分层示意：同一套接口，两条推理路线',
      egAria1: '分页 KV Cache 与 SSD 分层存储示意：多路并发共享缓存',
      egAria2: '算子融合示意：三次读写合并为一次',
      sapphireTitle: '蓝宝石亮起，\n智能开始工作',
      sapphireLead: '外覆合工艺将蓝宝石严密嵌入银白机身，每一道锐角切面都利落分明。硬如刚玉，成型与镜面抛光耗时 56 小时，亮起时自有它的分量。',
      glassTouchTitle: '绒光玻璃，触手温润',
      glassTouchLead: '一整面绒光肤感玻璃，把刺眼的光线化作柔和漫射，指尖触碰时细腻而安静。从看在眼里到拿在手里，RM-01 的质感始终如此。',
      craftScrollHint: '向下滚动，查看更多工艺',
      craftTitle: '材料、表面与装配\n每一处都有标准',
      craftMeshUnit: '目',
      craftStoryMaterial: '铝合金机身',
      craftStoryMaterialText: '整机以 6063 铝合金塑形，捧在手中的沉实与笃定，源自材料本身。',
      craftStoryFinish: '精细喷砂',
      craftStoryFinishText: '260 目精细喷砂赋予金属丝绒般的微米肌理，眼见细腻，触之清雅。',
      craftStoryRadius: '玻璃圆角',
      craftStoryRadiusText: '玻璃边缘以 R0.25 mm 微弧收边，与铝合金机身精密咬合。异质材料在此交汇，最见装配的功力。',
      craftStoryTolerance: '工艺公差',
      craftStoryToleranceText: '装配公差严控在 0.03 mm 以内。毫厘之间的执着藏在每一道接缝与收口里，经得起凑近细看。',
      footer: '泛灵（成都）人工智能科技有限公司',
      copyright: '© 2026 RMinte ( Chengdu ) Artificial Intelligence Technology Co., Ltd. · RM-01 Portable AI Supercomputer',
      contactButton: '联系我们',
      contactKicker: 'CONTACT',
      contactTitle: '联系我们',
      salesContact: '销售与渠道合作',
      manufacturingContact: '制造与供应链合作',
      supportContact: '售前与售后服务',
      pressContact: '媒体与公关垂询',
      communityContact: '产品与技术交流',
      sampleLoan: '样机借用',
      sampleApply: '点此申请',
      sampleLoadError: '申请表暂时无法加载，请重试或刷新页面',
      sampleReload: '刷新页面'
    },
    en: {
      langToggle: '中文',
      mobileMenu: 'Menu',
      closeMenu: 'Close',
      heroTitle: 'RM-01\nAI working for you, locally',
      heroLead: 'RM-01 unites a dedicated inference computer and a dedicated application computer inside one chassis—so intelligence takes root on site, working continuously and delivering real results.',
      exploreSpecs: 'Explore models & specs',
      scroll: 'Continue',
      specsTitle: 'Four tiers. One uncompromising standard.',
      specsKicker: 'RM-01 · MODELS & SPECS',
      specsClose: 'Close specifications',
      specsInferenceLabel: 'Dedicated inference computer',
      specsInferenceTasksLabel: 'Typical models & workloads',
      specsAppLabel: 'Dedicated application computer',
      specsAppTasksLabel: 'Built to run',
      specsFootnote: 'Both independent computers come standard with high-speed NVMe storage (configurable capacity) and single-cable USB-C PD 3.1 power.',
      specsStandardsTitle: 'STANDARD ACROSS EVERY RM-01',
      cartridgeTitle: 'Change the card, change the AI.',
      cartridgeLead: 'Your models, applications, and private data all live on one removable card. Slide it into RM-01 and it comes to life. Pull it out, and your privacy leaves the machine—right in the palm of your hand.',
      agentTitle: 'Connect to power.\nConnect to the world.',
      agentLead: 'One cable for power. One cable for the network. No power rewiring or server room required—smart glasses, laptops, routers, phones, and tablets all become gateways to dedicated local compute right beside you.',
      productTitle: 'TianshanOS, orchestrating the system as one',
      systemDemoTitle: 'TianshanOS interface demo',
      productLead: 'A miniature supercomputer deserves a refined operating system. TianshanOS coordinates RM-01’s inference computer, application computer, and storage as one—turning complex operations into an effortless out-of-the-box experience.',
      systemDemoAction: 'View interface demo',
      systemSpotlight: 'Featured by WIZnet Makers — Read how RM-01 builds out-of-band management with W5500',
      ledIntro: 'Beneath the velvet-touch glass lies a programmable dot-matrix display',
      ledTitle: 'A dot-matrix face\nfor your compute',
      ledLead: 'Hidden beneath the velvet-touch glass, RM-01’s programmable LED matrix is both a quiet status indicator and a personal canvas for your desk—showing live activity, system pulse, or custom pixel art at a glance.',
      ledToolAction: 'Open pixel display tool',
      filmTitle: 'See the system unfold',
      filmLead: 'Inside the compact chassis, the inference computer, application computer, security, network, and cooling assemblies each hold their own place. As the structure unfolds, the architecture of a complete local AI system comes into view.',
      thermalTitle: 'EricLake\nclosed thermal system',
      thermalLead: 'EricLake pairs ultra-thin custom blades, a bespoke motor, and an independent Z-shaped air duct to exhaust heat under high-concurrency loads. Refined through rounds of CFD simulation, its closed structure seals dust away from core components. Built for full-load sprints and quiet, day-after-day operation alike.',
      thermalDetailCaption: 'Ultra-high-speed injection-molded blades built for sustained, round-the-clock cooling.',
      ttiTitle: 'Ahead of\nthe heat',
      ttiText1: 'Inference never pauses, and neither does cooling. Through TTO, TTI observes the thermal state in real time, while a neural network forecasts power shifts over the next 90 seconds and projects temperatures at 15, 45, and 90 seconds. It looks beyond the temperature of the moment and remembers how heat has been building. Before temperatures climb, airflow is already in place; as heat settles, fan speed eases back without abrupt swings.',
      ttiText2: 'Trained on real operating data from live devices. For sudden, unpredictable workloads, the base thermal curve, configured limits, and independent protection policies always hold the line underneath.',
      ttiNow: 'Now',
      ttiLead: 'Lead',
      ttiTemp: 'Temp',
      ttiAirflow: 'Airflow',
      ttiNetwork: 'Neural network',
      ttiObserve: 'Observe',
      ttiPredict: 'Predict',
      ttiRegulate: 'Regulate',
      ttiCool: 'Cool',
      engineTitle: 'Our inference engine,\nbuilt to carry more',
      engineLead: 'Solid hardware and cooling sustain full-load runtime; our custom inference engine squeezes every drop of compute and VRAM efficiency out of RM-01—opening real headroom for larger models, longer contexts, and higher concurrency.',
      egL0P3T: 'Models and API',
      egL0P3S: 'Hugging Face · OpenAI & Anthropic compatible',
      egL0P2T: 'RMinte inference layer',
      egL0P2S: 'Custom vLLM · C++ / Rust engine',
      egL0P1T: 'NVIDIA CUDA',
      egL0P1S: 'Compute platform',
      egL1P3T: 'Concurrent requests',
      egL1P3S: 'Continuous batching',
      egL1P2T: 'Paged KV Cache',
      egL1P2S: 'Prefix reuse · Recurrent state',
      egL1P1T: 'VRAM / Memory',
      egL1P1S: 'Context capacity',
      egL1P0T: 'SSD',
      egL1P0S: 'Tiered context extension',
      egL2P3T: 'Model',
      egL2P3S: 'Merged projections · Kernel fusion',
      egL2P2T: 'Fused kernel',
      egL2P2S: 'Less data movement',
      egL2P1T: 'GPU compute',
      egL2P1S: 'Bandwidth and cache',
      egAria0: 'Layered view of inference software and CUDA: one interface, two inference paths',
      egAria1: 'Paged KV cache and tiered SSD storage: concurrent requests share the cache',
      egAria2: 'Kernel fusion: three reads and writes merged into one',
      sapphireTitle: 'When sapphire lights up,\nintelligence gets to work',
      sapphireLead: 'Exterior bonding sets synthetic sapphire flush into the silver-white chassis, keeping every faceted edge crisp. As hard as corundum, shaping and mirror polishing take 56 hours. When it lights up, you feel the weight of that craft.',
      glassTouchTitle: 'Velvet-touch glass, warm to the fingertips',
      glassTouchLead: 'A full face of velvet-touch glass softens harsh light into a quiet, even diffusion, fine and calm under your fingertips. From first glance to first touch, RM-01 keeps the same standard.',
      craftScrollHint: 'Scroll down to explore more craftsmanship',
      craftTitle: 'Materials, finish, and fit.\nA standard for every detail.',
      craftMeshUnit: 'mesh',
      craftStoryMaterial: 'Aluminum chassis',
      craftStoryMaterialText: 'Machined from 6063 aluminum alloy, its reassuring heft and solidity begin with the material itself.',
      craftStoryFinish: 'Fine sandblasted finish',
      craftStoryFinishText: '260-mesh fine sandblasting lends the metal a velvet-fine micro-texture—refined to the eye, crisp to the touch.',
      craftStoryRadius: 'Rounded glass edges',
      craftStoryRadiusText: 'Glass edges finished to an R0.25 mm radius meet the aluminum chassis in a precision fit. Where two distinct materials join, true assembly craft shows.',
      craftStoryTolerance: 'Manufacturing tolerance',
      craftStoryToleranceText: 'Assembly tolerances stay within 0.03 mm. That obsession with precision lives in every seam and edge, rewarding the closest inspection.',
      footer: 'RMinte AI',
      copyright: '© 2026 RMinte ( Chengdu ) Artificial Intelligence Technology Co., Ltd. · RM-01 Portable AI Supercomputer',
      contactButton: 'Contact',
      contactKicker: 'CONTACT',
      contactTitle: 'Contact us',
      salesContact: 'Sales & channel partnerships',
      manufacturingContact: 'Manufacturing & supply chain partnerships',
      supportContact: 'Pre-sales & after-sales service',
      pressContact: 'Media & press',
      communityContact: 'Product & technical discussions',
      sampleLoan: 'Demo unit loan',
      sampleApply: 'Apply here',
      sampleLoadError: 'The application could not load. Try again or refresh the page.',
      sampleReload: 'Refresh page'
    }
  }
};
