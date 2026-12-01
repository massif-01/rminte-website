# TianshanOS admin 日常使用指南

本指南面向使用 admin 账户的用户，介绍系统查看、设备控制、网络、文件和固件升级。终端、远程指令与自动化配置由 root 运维指南说明；安全管理请参阅单独的安全指南。

对应版本：0.7.0 · 修订日期：2026-12-01。

按设备页面显示的功能操作。部分选项需要指定硬件或配置才会出现。电脑上将指针停在图标按钮上，可查看按钮名称。手机表格较宽时，在表格内左右滑动查看其他列。

## 1. 开始使用

### 进入 WebUI

1. 在浏览器中打开管理员提供的设备网页地址（WebUI）。
2. 点击页面右上角的“登录”。
3. 用户名保持为 `admin`，输入设备提供的 admin 密码。
4. 点击“登录”。登录成功后，右上角会显示当前用户名。

使用默认密码登录后，页面会显示“安全提醒”。输入当前密码，再输入两次新密码，点击“立即修改”。两次新密码必须一致。点击“稍后修改”可关闭提醒。

改密成功后，用新密码重新登录。若提示“密码更新结果尚未确认”，新密码可能已生效。先尝试用新密码登录，避免反复提交改密。

连续输错密码导致账户锁定时，保持设备开机，等 5 分钟再试。重启会重新开始计时。

使用完毕后，点击右上角的“退出登录”。再次操作设备时需要重新登录。

页面提示没有权限时，先确认当前账户；登录失效时重新登录。随后检查刚才的操作结果。登录恢复不会重做之前的任务；不要直接重复上传、删除或升级。

### 切换语言

点击页面顶部的语言按钮，在菜单中选择中文或 English。页面内容和按钮名称会立即切换到所选语言。

### 页面导航

admin 日常使用的主要入口如下：

- “系统”：查看设备状态，控制模组、风扇和 LED，并进入 OTA 升级。
- “网络”：查看以太网和 DHCP 状态，设置 WiFi 和 NAT 网络转发。
- “文件”：管理 SD 卡和 SPIFFS 中的文件。
- “安全”：进入单独的安全管理页面，详细操作请查看安全指南。

## 2. 系统状态与常用操作

点击顶部导航中的“系统”进入系统页面。

### 查看资源与服务状态

“带外管理芯片资源监控”显示管理芯片的 CPU、DRAM 和 PSRAM 使用情况。这些读数不代表推理计算机或应用计算机的资源使用率。

- 点击“详情”，查看内存总量、已用和空闲空间等信息。
- 内存详情中标为“估算”的数值只供参考。出现警示时，保留页面信息，按说明检查。
- “服务”按钮显示运行中的服务数和服务总数。点击后可查看各项服务的状态和启动阶段。
- 服务状态异常时，先刷新。需要重启的服务按下方“重启单项服务”操作。

### 查看系统与电源信息

“系统总览”显示芯片、固件版本、ESP-IDF 版本和运行时间。日常使用主要核对固件版本；ESP-IDF 是设备所用系统框架的版本。

卡片右侧显示输入电压、内部电压、电流、功率和保护状态。

网络、风扇、温度和灯光等系统设置保存在设备内部。插入旧 SD 卡不会自动恢复这些设置。自动化配置另行管理，不要把应急副本当作整机备份。

保护状态旁的开关用于启用或停用低电压保护。启用后，设备会按保存的电压和等待时间，在低电压时关机、供电恢复后重新启动。

### 查看网络与时间

“网络与时间”显示以太网、WiFi、IP 地址、当前时间、同步状态、时间源和时区。

- 点击“同步时间”，将浏览器当前时间同步到设备。
- 点击“时区”，选择预设时区或填写页面支持的时区设置，然后保存。
- 点击“OTA 升级”，进入固件升级页面。

### 高级操作

#### 重启 TianshanOS

重启会暂时中断 WebUI 和设备管理功能。先完成正在进行的操作，再点击“重启”并确认。等待设备恢复，然后重新打开 WebUI。

#### 重启单项服务

重启服务会暂时中断该服务提供的功能。在“服务状态”中找到异常服务，点击该行的“重启”。操作完成后重新查看服务状态。

#### 调整关机设置

这些设置决定设备在低电压时何时关机，以及供电恢复后何时重新启动。请按设备的供电要求填写电压和等待时间。

点击“关机设置”，可以调整以下内容：

- “低电压阈值”：低于该电压后开始关机倒计时。
- “恢复电压阈值”：高于该电压后开始恢复流程。
- “关机倒计时”：检测到低电压后等待多久执行关机。
- “恢复保持时间”：电压恢复后等待多久确认供电稳定。
- “风扇停止延迟”：关机后等待多久关闭风扇。

保存后，页面会应用新的保护设置。

打开“关机设置”后，等待当前设置读取完成。提示显示默认值时，不要把它当作设备当前设置；核对电压和等待时间后再保存。读取期间可以取消。

#### 切换顶部 USB 连接目标

切换 USB 目标可能使当前连接的外设暂时断开。确认目标设备和正在进行的工作后再操作。

设备提供 USB 切换功能时，页面会显示“USB”按钮。每点击一次，顶部 USB 接口按 ESP、推理计算机、应用计算机的顺序切换到下一个目标。显示“已断开”时，表示当前没有接通目标。查看按钮上的目标名称和页面提示，确认切换结果。

## 3. 设备面板

“设备面板”位于“系统”页面，包含模组电源控制、快捷操作和数据组件。

### 控制推理计算机和应用计算机

界面中的“推理计算机”对应原 AGX，“应用计算机”对应原 LPMU。设备标识或命令中的 `agx`、`lpmu` 仍可能保留原写法，不要自行改名。

关闭模组前，先保存其中的工作并完成正常关机流程。强制断电可能造成未保存的数据丢失。

- “推理计算机电源”显示电源控制状态。点击按钮可上电或断电；操作后等待页面确认。
- “应用计算机电源”的“网络可达”表示网络能够连通，“网络不可达”表示网络无法连通；检测失败时，电源状态仍未知。这些结果不能单独证明计算机已开机或关机。
- 点击应用计算机按钮会触发一次与物理电源按钮相同的操作。随后等待检测和页面提示；结果未知时，先检查计算机和网络，不要连续点击。

### 使用快捷操作

快捷操作卡片由 root 用户配置。显示卡片和允许手动运行是两项设置；看得到卡片，不代表可以启动任务。

1. 查看卡片名称和说明，确认将要执行的任务。
2. 点击“启动”或卡片，阅读结果提示。处理中不要再次启动。
3. 提示已执行或已排队后，还要确认目标设备或任务的实际结果。有服务状态时，区分“进程运行中”和“已就绪”；多项任务可能显示“部分任务未就绪”。

包含远程后台任务的卡片还会提供“查看日志”和“停止”。点击日志按钮查看相关任务；有多条记录时，按任务名称和原主机选择。停止前确认目标，提交后等待结果，再检查是否已停止。关闭日志或停止实时查看，不会停止任务。

“运行记录”可能包含以前启动的任务，不代表它们仍在运行。需要时点击“核验远端状态”。Admin 可通过相关卡片进入；系统页独立的“运行记录”按钮只对 root 显示。没有对应按钮或无法确认结果时，请 root 用户检查。

无法启动时，按提示处理，不要连续点击：

- 规则已停用，或不允许手动触发：请 root 用户检查规则设置。看得到卡片，不代表可以运行。
- 任务或后台操作正在处理：等待结果，不要重复启动。
- 同一任务已有运行记录：先检查原任务的状态和日志，不要重复启动。需要结束原任务时，停止并核验；无法处理时，请 root 用户检查。
- 配置尚未加载、缺少关联项或自动化已暂停：请 root 用户检查配置和启停状态。

显示正在自动启动或等待重试时，按页面提示等待。暂时无法启动时，每 30 秒再试，最多等待 6 分钟；上次结果未确认时先检查，不重复启动。手动执行失败不会自动重跑。等待结束后，按提示检查设备和网络，再决定是否点击“启动”。

完成一次点击后，等待几秒再启动其他操作。关闭页面、删除卡片或重启 TianshanOS，都不会替你停止远程主机上的后台服务。要让服务保持停止，请 root 用户先停用可能再次启动它的自动规则。

长按卡片，出现排序提示后拖动，可以调整显示顺序。

没有卡片时，先阅读说明。配置加载中就等待；页面报告无法加载时，保留原因并联系 root 用户。只是没有配置快捷操作时，请 root 用户检查规则的“显示在面板”设置。

规则修改或导入后，当前配置会更新，不需要为了切换规则而重启。卡片任务刚被调整时，先请 root 用户确认任务内容，再执行。

不要为了恢复卡片，自行重启正在提供服务的设备。

### 管理数据组件

数据组件用于在“设备面板”中持续显示设备数据。

1. 点击“组件管理”。
2. 选择刷新间隔，或关闭自动刷新。
3. 添加预设组件，或选择页面提供的组件样式和数据来源。
4. 根据需要编辑名称、显示方式和单位，然后保存。

已有组件可以编辑、删除和调整顺序。也可以直接点击组件卡片进入编辑界面。长按组件后拖动，可以改变它在面板中的位置。

宽度选项中的“小”“中”“大”分别占一、二、三列；窄屏会自动收窄。编辑图标时，按页面示例填写图标名称。双数值组件的两个数值分别取自各自的数据设置，核对两项来源是否正确、数据是否更新。

“加载数据组件失败”不代表没有配置，处理原因后再读取。保存失败或保存结果未确认时，保留当前内容并检查提示；不要把页面仍显示着修改内容当作已经保存成功。

## 4. 风扇管理

“风扇控制”位于“系统”页面。卡片显示设备提供的风扇。设置曲线前，核对风扇编号。

### 查看风扇状态

第一张风扇卡片显示“有效温度”。每张卡片的大百分比是设备确认的调速值。实际转速单独用 RPM 显示。百分比显示 `--` 时，当前输出尚未确认。

拖动手动滑块时，滑块旁显示准备设置的值，大百分比仍显示当前输出。松开滑块后，查看提示和更新后的读数。“请求设置”与当前输出不同，说明不能只凭请求值判断调速已经生效。

智能模式会逐步调整输出。卡片会显示“按曲线运行”“保护介入”或“温度失效”等状态。可用的温度参考包括“安全参考”“45 秒预测”和“升温速度”。

出现“温度失效”时，检查温度来源是否仍在更新。设备会采用温度失效时的保护调速。点击“TTI”可查看智能热控说明。

点击区域顶部的刷新按钮，重新获取状态。出现“未能完成风扇调节”或输出未确认时，检查设备状态后再决定是否重试。

### 选择运行模式

| 模式 | 作用 |
| --- | --- |
| “关闭” | 停止风扇。 |
| “手动” | 用滑块设置固定的调速百分比，范围为 0-100%。 |
| “曲线” | 按已设置的温度与调速百分比对应关系运行。 |
| “智能” | 以基础曲线为参考，根据温度趋势和过去的调速情况调整散热；需要保护时采用保护调速。 |

关闭风扇或将调速值设得太低会影响散热。先检查设备负载和温度，调整后继续观察。切换模式后等设备确认。“转速调节”滑块只在手动模式显示，当前输出未确认时不可调节。

如果提示“风扇模式已切换，但未保存”，先查看卡片上的模式和调速值。重启后可能恢复旧模式。

### 设置风扇曲线

点击“风扇控制”区域顶部的“曲线”，打开“风扇曲线管理”。卡片内的“曲线”只切换运行模式。

1. 在“风扇”中选择要调整的编号，并与系统页卡片核对。
2. 在“温度变量绑定”中点击“添加变量”，选择温度来源并填写权重。
3. 点击“绑定”。曲线和智能模式共用这组温度来源。绑定多个变量时，逐个确认读数仍在更新。有一个来源失效，剩余读数就不能作为这组变量的完整加权温度。
4. 在“曲线节点”中添加或编辑节点。每条曲线至少需要 2 个节点，最多支持 10 个。
5. 设置“最小转速”和“最大转速”。这里填写的是调速百分比，最小值不能高于最大值。
6. 设置“温度回差”和“最小调节间隔”。回差范围为 0-20°C，可减少温度小幅波动造成的频繁调速。间隔范围为 500-30000 ms，1000 ms 等于 1 秒。
7. 点击“保存曲线”。成功后，设置被保存，所选风扇切换到曲线模式。若希望继续使用智能热控，返回风扇卡片点击“智能”。

保存失败时，先查看具体提示并检查当前状态，再决定是否重试。解除温度绑定后，也应检查有效温度和风扇状态。

打开设置或切换风扇后，等待当前设置读取完成。页面提示显示默认值或此前草稿时，这些值不代表设备当前设置，核对后再保存。温度绑定也要确认读取和绑定结果。

出现“风扇设置已应用，但配置未全部保存”时，当前调节可能已经生效，重启后却可能恢复旧设置。检查风扇实际状态，确认设备内部存储可用后再保存；不要靠重启判断是否保存成功。

### 导入和导出曲线

- 点击“导入配置”，选择曲线 JSON 文件。JSON 是保存曲线数据的文件格式。检查载入的节点、限制和风扇编号，再点击“保存曲线”使其生效。
- 点击“导出配置”，浏览器会下载当前曲线，并尝试将副本保存到 SD 卡的 `/sdcard/config` 目录。分别检查浏览器下载结果和页面提示的 SD 卡保存结果。

### 使用测试温度

测试温度会临时替代正常温度来源，并影响曲线或智能调速。测试期间持续观察风扇和设备状态。

1. 在“测试温度”中输入 0-100°C。
2. 点击“测试”，观察当前输出、状态和风扇响应。
3. 测试结束后点击“清除测试”，恢复正常温度来源，并确认有效温度已恢复。

## 5. LED 管理

“LED 控制”位于“系统”页面，只显示设备提供的 LED。不同 LED 可用的功能不同。

### 常用控制

- 使用卡片底部的灯泡按钮开启或关闭 LED。
- 拖动亮度、色相和饱和度三条滑块。亮度控制明暗，色相选择颜色，饱和度在白色和彩色之间调整；饱和度为 0 时是白光。松开色相或饱和度滑块后才应用颜色。
- 点击动画按钮进入“LED 设置”，在“程序动画”中选择动画并使用对应的播放或停止按钮。
- 点击卡片右下角的保存图标，保存当前 LED 配置。
- 点击“全部关闭”关闭所有 LED，并查看页面报告的结果。部分关闭失败时，检查对应设备。

### LED 矩阵高级功能

矩阵设备的卡片提供相应功能图标，打开后可在“LED 设置”中切换分组：

- “程序动画”：选择和运行动画。
- “图像/QR码”：在卡片的“类型”中选择图像或 QR 码，再从 SD 卡选择图像，或输入 QR 码内容。
- “文本显示”：填写文字，并设置字体、对齐、滚动、前景色和背景。
- “后处理滤镜”：选择滤镜及参数，再应用或停止。
- “色彩校正”：调整显示效果，并按页面按钮重置、导入或导出设置。

操作后检查灯光或矩阵画面。只使用页面提供的功能。设置失败时，按提示检查文件、输入和设备状态。

## 6. 网络管理

点击顶部导航中的“网络”进入“网络设置”。修改网络模式、热点或 NAT 设置可能断开 WebUI。保存前，确认能用新的网络地址重新连接设备。

### 查看网络状态

页面顶部显示以太网、WiFi 客户端和 WiFi 热点的连接状态。进入对应面板，可以查看 IP 地址、子网掩码、网关、DNS、MAC 地址、SSID、信号和接入设备数量等信息。

以太网面板用于查看当前链路和地址信息，不提供地址修改入口。

### 选择 WiFi 模式

| 模式 | 作用 |
| --- | --- |
| “关闭” | 关闭 WiFi。 |
| “站点 (STA)” | 让设备连接现有 WiFi 网络。 |
| “热点 (AP)” | 让设备提供 WiFi 热点。 |
| “STA+AP” | 同时连接现有 WiFi，并保留设备热点。 |

选择模式后等待页面刷新状态。切换模式期间，当前无线连接可能暂时断开。

### 连接 WiFi

1. 将 WiFi 模式设置为“站点 (STA)”或“STA+AP”。
2. 在“站点连接”中点击“扫描”。
3. 从列表中选择网络。列表会显示 SSID、信号强度、信道和认证方式。
4. 输入密码并确认。开放网络可以将密码留空。
5. 等待状态变为“已连接”，并确认页面显示新的 IP 地址。

点击“断开”可以结束当前 WiFi 客户端连接。

### 配置 WiFi 热点

1. 将 WiFi 模式设置为“热点 (AP)”或“STA+AP”。
2. 在“热点”区域点击“配置”。
3. 填写 SSID。密码留空会创建开放热点；设置密码时至少输入 8 位字符。
4. 选择信道，并根据需要启用“隐藏 SSID”。
5. 点击“应用”，等待热点状态更新。

点击“设备”可以查看当前连接到热点的设备。

### 设置主机名

在“网络服务”的“主机名”区域输入新名称，然后点击“设置”。主机名更新后，页面会显示当前名称。

### 查看 DHCP 客户端

DHCP 会自动为接入设备分配网络地址。点击“客户端”，选择“WiFi AP”或“Ethernet”，查看当前分配记录。点击刷新按钮可以重新加载列表。

### 高级网络操作

#### 设置 NAT 网关

NAT 用于在设备的网络接口之间转发网络流量。启用或停用 NAT 后，点击“保存”保留当前设置。操作完成后检查 WiFi 和 Ethernet 状态。

#### 通过应用计算机接入上层网络

此操作通过已配置的应用计算机接入网络。先在系统页将 USB 切换到“应用计算机”，确认网络线缆已接好。该计算机的 SSH 主机需要启用密钥认证，并已核对主机指纹；相关设置由 root 用户按安全指南检查。

准备该主机 SSH 账号的 sudo 密码。这个密码用于允许账号修改系统设置，可能与 WebUI 登录密码不同。

1. 在“接入上层网络”区域点击“通过应用计算机接入”。
2. 在弹窗中输入“应用计算机 sudo 密码”，再点击接入按钮。密码仅用于本次操作，不保存；下次执行需要重新输入。
3. 等待处理结束，不要重复启动。
4. 结果窗口显示互联网连接正常和网络配置已完成时，才表示接入成功。
5. 关闭结果窗口后，可点击“查看结果”再次打开。失败或结果未确认时，阅读原因和失败阶段；需要更多信息时展开“执行日志”。密码错误时核对密码，找不到互联网连接时检查网络接线与上层网络。

提示主机指纹未确认或发生变化时，先请 root 用户核对身份，不要反复接入或跳过校验。日志中的远程脚本输出可能保留原语言；可以保留输出供检查。

状态获取失败不等于脚本已经停止。先点击页面提供的“刷新状态”确认当前执行情况，再决定是否重新接入。

## 7. 文件管理

点击顶部导航中的“文件”进入“文件管理”。

SD 卡是可插拔存储，SPIFFS 是设备内部文件存储。点击“SD 卡”或“SPIFFS”切换位置。页面上方显示当前文件夹路径；点击路径中的文件夹名称，可以返回上一级或更早的目录。

### 浏览和管理文件

- 点击文件夹名称进入该目录。
- 点击文件右侧的下载按钮，将文件保存到浏览器的下载位置。
- 点击重命名按钮，输入新名称并确认。
- 点击“新建文件夹”，输入文件夹名称并创建。
- 点击刷新按钮重新加载当前目录和存储状态。

浏览和下载文件前，请先登录。上传、删除、重命名、新建文件夹和挂载或卸载 SD 卡需要 Admin 或 Root 权限。受保护的配置请从对应的配置页面管理。

### 上传文件

文件只能上传到 SD 卡，不能上传到 SPIFFS。先确认 SD 卡已挂载。

1. 点击“SD 卡”，进入要上传文件的目录。
2. 点击“上传文件”。
3. 点击上传区域选择一个或多个文件，或将文件拖入该区域。
4. 检查上传列表，移除不需要的文件。
5. 点击“上传”，等待每个文件显示完成状态。

如果提示文件替换结果未确认，先检查目标文件和保留的旧副本。确认恢复前，保留临时文件。核对后再决定是否重新上传。

上传 `.tscfg` 配置包后，页面可能显示验证结果。“已验证”只说明检查通过。通用配置包的一键应用在此版本不可用，请从对应的配置页面导入受支持的包。

规则配置包请交给 root 用户，从“自动化”页面导入。不要用普通文件上传代替规则导入。其他配置包的来源和签名说明见安全指南。

### 批量操作

勾选文件或文件夹后，页面会显示批量工具栏。

- “批量下载”下载选中的文件。文件夹不会加入下载内容。
- “批量删除”删除选中的文件和文件夹。
- “取消选择”清除当前选择。

### 删除文件或文件夹

删除操作无法从 WebUI 撤销。删除文件夹时，其中的全部内容也会被删除。确认名称和路径后，再点击“删除”或“批量删除”并确认。

自动化管理的文件受到保护。向 `/sdcard/config/automation` 上传或覆盖文件，以及删除、重命名这个目录或包含它的父目录，可能被拒绝。看到“这是自动化使用的配置文件”时，请 root 用户从配置页面处理，不要改用终端绕过限制。

### 挂载和卸载 SD 卡

卸载后，SD 卡中的文件会暂时无法访问。先确认上传、下载等文件操作已结束，再点击“卸载 SD”。

卸载或换卡可能让自动化改用内部应急配置。这份配置可能较旧，已启用的自动规则仍可能运行；没有可用副本时，自动化可能无法运行。先请 root 用户确认可以卸载。卡上的图片、字体和日志会暂时无法访问。

SD 卡未挂载时，页面会显示“挂载 SD”。点击该按钮，等待存储状态变为“已挂载”，随后重新进入 SD 卡目录。

挂载成功不等于已改用卡内自动化配置。重新插卡后，需要 root 用户选择使用哪份配置，不会自动覆盖或合并。

## 8. OTA 更新

在“系统”页面的“网络与时间”区域点击“OTA 升级”，进入“固件升级”。

更新过程中设备会重启，WebUI 会暂时断开。开始前应保存正在进行的工作，并保持设备供电稳定。升级进度尚未完成时不要关闭设备。

### 选择升级方式

升级前先备份配置和重要文件，再确认设备采用哪种存储布局。

- 已采用 0.6.3 引入的新分区布局时，可根据发布说明通过 WebUI 升级到 0.7.0。使用同一发布版的 `TianshanOS.bin` 和 `www.bin`。
- 仍使用 0.6.2 等旧分区布局时，请设备管理员或提供方按 0.7.0 的 USB／串口升级包说明操作。网页升级不能完成这次布局迁移。
- 不清楚设备布局或使用定制固件时，先请设备提供方确认升级方式。

### 首次从旧分区布局升级

串口配套工具保留密钥和 SD 卡。首次启动可能读取或迁移旧配置。如果交付要求“清空旧配置、重新配置”，请设备管理员或提供方按交付说明处理。不要全片擦除或使用旧分区表。

升级和首次启动期间不要断电。完成后，检查登录、网络、风扇、灯光、SSH 主机和自动化规则。不要在尚未确认规则内容时测试带有断电、重启或远程命令的任务。

该配套包会更新两个应用槽，不能假定另一个槽仍保留旧版本。忘记 root 密码时，只使用提供方确认与 0.6.3 布局匹配的恢复方案，不要刷入旧版密码重置固件。

下面的网页更新方法用于发行方确认可通过 OTA 安装的版本，不能代替首次布局升级。

### 从 OTA 服务器检查更新

1. 查看“当前版本”。同为 0.6.3 也可能是不同修订构建。核对完整版本、构建时间和发行方说明。
2. 0.7.0 的默认服务器是 `https://ota.rminte.com`。从旧版升级时，先按发布说明核对页面上的地址。要使用管理员提供的服务器，在“OTA 服务器”填写地址并点击“保存”。在 0.7.0 中，清空该字段再保存可恢复默认地址。
3. 点击“检查更新”。
4. 页面会显示“发现新版本”“已是最新版本”“服务器版本较旧”或错误信息。
5. 确认目标版本后，点击“立即升级”或页面显示的升级按钮。
6. 等待下载、安装和重启完成。需要中止时，使用页面显示的中止按钮；只在按钮可用的阶段操作。
7. 等待页面确认升级后的固件，再重新连接 WebUI，核对“当前版本”和设备状态。

“升级进度”单独显示当前阶段。进度达到 100% 或显示文件已写入，不代表重启和版本核对已完成。出现“升级结果未确认”或“启动的固件与升级目标不符”时，保留提示，检查设备当前版本；不要直接重复升级。无法确认时，请 root 用户或设备提供方检查。

升级同时包含 WebUI 时，固件和 WebUI 会依次更新。请使用同一发布版本的配套主固件和 WebUI 资源。升级后仍显示旧界面时，尝试强制刷新浏览器，再核对版本和页面。

如果固件已写入、WebUI 更新失败，先检查配套的 `www.bin` 是否可用。页面提供“重试 WebUI 升级”时，可用它继续网页更新。

### 手动升级

展开“手动升级”后，可以选择以下方式：

- “从 URL 升级”：填写固件 URL，根据发布说明勾选“同时升级 www”，然后点击“升级”。www 指设备网页界面的资源文件。
- “从 SD 卡升级”：填写固件文件路径，例如 `/sdcard/firmware.bin`。勾选“同时升级 www”时，确保同目录中也有该版本的 `www.bin`。

从 URL 升级时，“跳过证书校验”用于跳过 HTTPS 服务器证书验证。勾选后，设备无法通过该证书确认下载服务器的身份。日常升级请保持未勾选；遇到证书错误时，请先联系管理员检查服务器地址和证书。

### 分区管理与回滚

登录后，在“分区管理”查看当前运行分区和其他可用分区。

- “标记有效”会确认当前运行版本，并取消该版本的自动回滚保护。确认当前版本运行正常后再执行。
- “回滚到此版本”会选择另一可启动版本，并通过重启切换。回滚会中断当前服务，执行前应确认目标版本和相关数据兼容。

操作完成并重启后，重新打开 WebUI，核对当前版本和设备状态。

0.6.3 改变了配置保存方式和设备分区布局。不要直接回退到不兼容的旧固件。确需降级时，请设备提供方确认完整的固件、布局和配置恢复方案。

回滚不会恢复旧配置格式，也不保证旧规则可用。

## 9. 安全管理入口

点击顶部导航中的“安全”进入安全管理页面。SSH 密钥、远程主机、主机指纹、HTTPS 证书、配置包和账户管理的详细步骤见《TianshanOS 安全指南》。

Root 可在“安全”中展开“账号安全”管理密码。修改 Root 密码后，Root 需要重新登录。设置或重置 Admin 密码后，Admin 需要重新登录，当前 Root 登录仍可使用。

### 遇到失败或结果未确认

页面加载失败时，点击“重试”。如果刚提交过操作，页面恢复后先核对结果，再决定是否重做。

字段旁出现红色错误说明时，按提示修正后再保存。标记消失不代表已经保存成功；还要检查保存提示和列表。

先看哪项操作失败，再阅读原因和下一步。提示没有说明原因时，不要猜测。

有“详情”时，点击查看。点击“收起”可隐藏详情。页面提供 × 时，可点击它关闭提示。需要求助时，保留提示和详情，交给 root 用户检查。

提示或详情较长时，在该区域内滚动查看完整内容，再决定下一步。

出现“结果未确认”时，先刷新并检查设备、文件或任务状态。超时或断开连接不代表操作没有执行；不要立即重复断电、删除、启动任务或升级。仍无法确认时，请 root 用户检查。

批量操作后，分别核对成功、失败和未确认的项目。下载文件后，检查浏览器下载列表。

# TianshanOS Admin User Guide

This guide covers system checks, device controls, networking, files, and firmware updates for the admin account. The Root Operations Guide covers terminal access, remote commands, and Automation configuration. See the separate Security Guide for security management.

Version covered: 0.7.0. Revised December 1, 2026.

Use the controls shown on your device. Some need specific hardware or configuration. On a computer, hover over an icon button to see its name. On a phone, swipe within a wide table to view its other columns.

## 1. Getting Started

### Open the WebUI

1. Open the device’s web interface (WebUI) using the address provided by your administrator.
2. Select “Login” in the upper-right corner.
3. Keep `admin` as the username and enter the admin password supplied with the device.
4. Select “Login.” After a successful login, the current username appears in the upper-right corner.

Logging in with the default password opens a “Security Reminder.” Enter the current password, then enter the new password twice and select “Change Now.” Both new-password entries must match. Select “Later” to close the reminder.

After changing your password, sign in again with the new one. If the page cannot confirm the change, the new password may already work. Try signing in with it before submitting another change.

If too many incorrect attempts lock your account, keep the device on and wait 5 minutes. Restarting resets the timer.

When you have finished, select “Logout” in the upper-right corner. You will need to sign in again to use the device.

If permission is denied, check the account. If the login has expired, sign in again. Then check the result of the previous operation. Signing in does not repeat an earlier task. Do not immediately upload, delete, or upgrade again.

### Switch Languages

Select the language button at the top of the page, then choose Chinese or English. Page content and control labels switch immediately.

### Page Navigation

The main admin pages are:

- “System”: View device status, control modules, fans, and LEDs, and open OTA Update.
- “Network”: Check Ethernet status and DHCP clients, configure WiFi, and manage NAT forwarding.
- “Files”: Manage files on the SD Card and SPIFFS.
- “Security”: Open the separate security management page. See the Security Guide for instructions.

## 2. System Status and Routine Operations

Select “System” in the top navigation.

### View Resource and Service Status

“Management Chip Resources” shows CPU, DRAM, and PSRAM usage on the management chip. These readings do not show resource usage on the Inference Computer or Application Computer.

- Select “Details” to view total, used, and free memory and other memory information.
- Values marked “estimated” in memory details are for reference only. If a warning appears, keep the page information and follow its guidance.
- “Services” shows the number of running services and the total. Select it to view each service’s state and startup stage.
- If a service reports a problem, refresh its status. To restart it, follow “Restart One Service” below.

### View System and Power Information

“System Overview” shows the chip, firmware version, ESP-IDF version, and uptime. For routine use, check the firmware version. ESP-IDF is the version of the system framework used by the device.

The right side of the card shows input voltage, internal voltage, current, power, and protection status.

System settings such as networking, fans, temperature, and lighting are saved inside the device. Inserting an old SD card does not restore them. Automation configuration is managed separately; its emergency backup is not a full-device backup.

The switch beside the protection status enables or disables low-voltage protection. When enabled, the device uses the saved voltages and delays to shut down at low voltage and restart after power recovers.

### View Network and Time

“Network & Time” shows Ethernet, WiFi, IP address, current time, sync status, time source, and timezone.

- Select “Sync Time” to copy the browser's current time to the device.
- Select “Timezone,” choose a preset or enter a supported timezone setting, then save.
- Select “OTA Update” to open the firmware update page.

### Advanced Operations

#### Reboot TianshanOS

A reboot temporarily interrupts the WebUI and device management. Finish active operations, then select “Reboot” and confirm. Wait for the device to recover, then reopen the WebUI.

#### Restart One Service

Restarting a service temporarily interrupts the function it provides. Open “Service Status,” find the affected service, and select “Reboot” on that row. Check its status again when the operation finishes.

#### Change Shutdown Settings

These settings control when the device shuts down after a voltage drop and when it starts again after power recovers. Use values that match your device’s power requirements.

Select “Shutdown Settings” to change:

- “Low Voltage Threshold”: Starts the shutdown countdown below this voltage.
- “Recovery voltage threshold”: Starts recovery above this voltage.
- “Shutdown Countdown”: Sets the delay before shutdown after low voltage is detected.
- “Recovery hold time”: Sets the wait time used to confirm stable power recovery.
- “Fan Stop Delay”: Sets the delay before fans stop after shutdown.

Save the form to apply the updated protection settings.

After opening “Shutdown Settings,” wait for the current settings to load. If the page says it is showing defaults, do not treat them as the device's current settings. Review the voltages and wait times before saving. You can cancel while loading.

#### Switch the Top USB Target

Switching the USB target may temporarily disconnect an attached device. Confirm the target and finish active work before continuing.

Devices that support USB switching show a “USB” button. Each click switches the top USB port to the next target: ESP, Inference Computer, then Application Computer. “Disconnected” means no target is connected. Check the target shown on the button and the page message to confirm the result.

## 3. Device Panel

The “Device Panel” is on the “System” page. It contains module power controls, Quick Actions, and data widgets.

### Control the Inference Computer and Application Computer

“Inference Computer” is the former AGX label; “Application Computer” is the former LPMU label. Device identifiers and commands may still use `agx` and `lpmu`. Do not rename those identifiers yourself.

Save work on the module and complete its normal shutdown process before removing power. Forced power-off can cause loss of unsaved data.

- “Inference Computer Power” shows the power-control state. Select it to switch power on or off, then wait for confirmation.
- On “Application Computer Power,” “Network reachable” means the network can be reached; “Network unreachable” means it cannot. A failed check leaves the power state unknown. These results alone do not confirm whether the computer is powered on or off.
- Selecting the Application Computer button triggers the same action as pressing its physical power button. Wait for the check and the displayed result. If the result is unknown, check the computer and network before pressing the button again.

### Use Quick Actions

A root user configures Quick Action cards. Card visibility and manual execution are separate settings. Seeing a card does not mean you can start its task.

1. Read the card name and description to identify the task.
2. Select “Start” or the card and read the result. Do not start it again while processing.
3. An executed or queued message still needs an actual result check on the target device or task. If a service state is shown, distinguish “Process running” from “Ready.” A card with several tasks may show “Some tasks are not ready.”

Cards with remote background tasks also offer “View Log” and “Stop.” Open the logs to review the related tasks. If several records appear, choose by task name and original host. Check the target before stopping it, wait for the result, then verify that it stopped. Closing the log or stopping log updates does not stop the task.

“Run records” can include tasks started earlier; their presence does not mean they are still running. Select “Verify remote state” when needed. Admin users can enter through the relevant card; the separate “Run records” button on System is shown only to root. If a control is unavailable or the result remains unclear, ask a root user to check.

If starting is blocked, follow the reason shown. Do not keep selecting start:

- Rule disabled or manual triggering not allowed: Ask a root user to check the rule settings. A visible card is not permission to run it.
- A task or background operation is in progress: Wait for its result. Do not start it again.
- A run record already exists for the task: Check the original task's state and logs instead of starting it again. If it needs to end, stop and verify it. Ask a root user to check if you cannot resolve it.
- Configuration not loaded, a required item missing, or Automation paused: Ask a root user to check the configuration and enable state.

If the page reports automatic starting or a retry wait, let it continue. Temporary start failures are retried every 30 seconds for up to 6 minutes. An unconfirmed start is checked before another launch. A failed manual run is not automatically repeated. When the wait ends, check the device and network as directed before deciding whether to select “Start.”

After triggering one action, wait a few seconds before starting another. Closing the page, deleting a card, or restarting TianshanOS does not stop background services on remote hosts. To keep a service stopped, ask a root user to disable any automatic rule that could start it again.

Press and hold a card until the reorder indicator appears, then drag it to change the display order.

If no cards appear, read the explanation. Wait if configuration is loading. If loading failed, keep the reason and contact a root user. If no Quick Actions are configured, ask a root user to check the rules’ “Show on panel” setting.

Editing or importing a rule updates the current configuration; a restart is not needed to switch rules. If a card's task was changed, ask a root user to confirm its contents before running it.

Do not restart a device providing active services just to restore a card.

### Manage Data Widgets

Data widgets continuously display device data in the “Device Panel.”

1. Select “Widget Manager.”
2. Choose a refresh interval or disable automatic refresh.
3. Add a preset widget, or choose a component style and data source offered by the page.
4. Edit its label, display style, and unit as needed, then save.

Existing widgets can be edited, deleted, and reordered. You can also select a widget card to edit it. Press and hold a widget, then drag it to a new position.

“Small,” “Medium,” and “Large” use one, two, and three columns; they fit within narrower screens. When editing an icon, enter its name using the example on the page. Each value in a dual-value widget has its own data setting. Check that both sources are correct and the data updates.

“Failed to load data widgets” does not mean no configuration exists. Resolve the cause and read it again. If saving fails or its result is unconfirmed, keep the current content and check the message. Seeing your changes on the page does not confirm they were saved.

## 4. Fan Management

“Fan Control” is on the “System” page. Fan cards show the fans provided by your device. Check the fan number before changing a curve.

### View Fan Status

The first fan card shows “Effective Temp.” Each card shows the confirmed fan output as a large percentage. The measured speed appears separately in RPM. A percentage of `--` means the current output is unconfirmed.

While you drag the manual slider, the value beside it shows the proposed setting. The large percentage continues to show the current output. Release the slider, then check the message and updated reading to confirm the change. If a requested setting differs from the current output, do not assume it has already taken effect.

Smart mode adjusts the output in steps. The card shows states such as “Following curve,” “Protection active,” or “Temperature stale.” It can also show “Safety reference,” “45 s forecast,” and the rate of temperature change.

If the temperature becomes invalid, check that its source is still updating. The device switches to protective control for temperature loss. Select “TTI” for an explanation of Smart thermal control.

Use the refresh button in the section header to fetch the current state. If adjustment fails or the output is unconfirmed, check the device before deciding whether to retry.

### Select an Operating Mode

| Mode | Purpose |
| --- | --- |
| “Off” | Stops the fan. |
| “Manual” | Uses a fixed control percentage set with the 0-100% slider. |
| “Curve” | Follows the configured temperature-to-control-percentage curve. |
| “Smart” | Uses the base curve, temperature trends, and past adjustments to control cooling. Uses protective control when needed. |

Stopping a fan or setting its output too low reduces cooling. Check the load and temperature before and after changing the setting. Wait for the device to confirm a mode change. The “Speed Adjust” slider appears only in Manual mode. It is disabled when the output is unconfirmed.

If the page says the mode changed but could not be saved, check the mode and output on the card. A restart may restore the previous mode.

### Configure a Fan Curve

Select “Curve” in the Fan Control section header to open “Fan Curve Management.” The “Curve” button inside a card only changes the operating mode.

1. Under “Fan,” choose the number to adjust and check it against the System page.
2. Under “Temperature variable binding,” add temperature variables and assign weights.
3. Select “Bind.” Curve and Smart modes share these temperature sources. If you bind several variables, check that each reading still updates. If one source stops reporting, the remaining readings cannot provide the full weighted temperature.
4. Add or edit “Curve nodes.” Each curve needs at least 2 nodes and supports up to 10.
5. Set “Minimum speed” and “Maximum speed” as control percentages. The minimum must not exceed the maximum.
6. Set “Temperature hysteresis” and “Minimum interval.” Hysteresis accepts 0-20°C and reduces frequent adjustments caused by small temperature changes. The interval accepts 500-30000 ms; 1000 ms is 1 second.
7. Select “Save curve.” After a successful save, the selected fan switches to Curve mode. To use Smart thermal control, return to the card and select “Smart.”

If saving fails, read the message and check the current state before retrying. After unbinding temperature variables, check the effective temperature and fan state as well.

After opening settings or choosing another fan, wait for its current settings to load. If the page says it is showing defaults or an earlier draft, those values do not confirm the device's current settings. Review them before saving. Check the read and save results for temperature bindings too.

If the message says the fan settings were applied but not fully saved, the current adjustment may already be in effect. A restart may restore earlier settings. Check the actual fan state, confirm that device storage is available, then save again. Do not restart the device just to test whether the save worked.

### Import and Export a Curve

- Select “Import Config” and choose a curve JSON file. JSON is the file format used to store curve data. Review the nodes, limits, and fan number, then select “Save curve” to apply them.
- Select “Export Config” to download the current curve. The page also attempts to save a copy under `/sdcard/config` on the SD card. Check the browser download and the reported SD-card result separately.

### Use a Test Temperature

A test temperature temporarily replaces the normal source and affects Curve or Smart control. Monitor the fan and device throughout the test.

1. Enter 0-100°C under “Test Temp.”
2. Select “Test” and observe the current output, state, and fan response.
3. Select “Clear Test” when finished. Check that the effective temperature has returned to its normal source.

## 5. LED Management

“LED Control” is on the “System” page and shows the LEDs provided by the device. Available features vary by LED.

### Routine Controls

- Use the light-bulb button at the bottom of a card to turn the LED on or off.
- Use the brightness, hue, and saturation sliders. Brightness controls how bright the light is; hue chooses the color; saturation moves between white and color. Saturation at 0 gives white light. Hue and saturation changes are applied when you release the slider.
- Use the animation button to open “LED Settings.” Select an animation under “Programmatic Animation,” then use its play or stop control.
- Select the save icon at the bottom right of the card to save the current LED configuration.
- Select “All Off” to turn off all LEDs and check the reported result. If some fail, check those devices.

### Advanced LED Matrix Features

Matrix cards provide icons for the available features. Open one, then switch between these groups in “LED Settings”:

- “Programmatic Animation”: Select and run an animation.
- “Image/QR Code”: Choose image or QR code under “Type” in the card, then select an SD-card image or enter the QR content.
- “Text Display”: Set text, font, alignment, scrolling, foreground, and background.
- “Post-processing Filter”: Choose a filter and parameters, then apply or stop it.
- “Color Correction”: Adjust the display and use the available reset, import, or export controls.

Check the actual light or matrix display after applying a change. Use only the features shown. If a setting fails, follow the message to check the file, input, or device state.

## 6. Network Management

Select “Network” in the top navigation to open “Network Settings.” Changing the network mode, hotspot, or NAT settings may interrupt the current WebUI connection. Before saving, make sure you can reconnect through the new network address.

### View Network Status

The top of the page shows the state of Ethernet, the WiFi client, and the WiFi AP. Open the related panel to view IP address, subnet mask, gateway, DNS, MAC address, SSID, signal, and connected-device counts when available.

The Ethernet panel displays the current link and address information. It does not provide address editing controls.

### Select a WiFi Mode

| Mode | Purpose |
| --- | --- |
| “Off” | Turns WiFi off. |
| “Station (STA)” | Connects the device to an existing WiFi network. |
| “Access Point (AP)” | Makes the device provide a WiFi hotspot. |
| “STA+AP” | Connects to an existing WiFi network while keeping the device hotspot available. |

After choosing a mode, wait for the page to refresh the state. The current wireless connection may be interrupted during the switch.

### Connect to WiFi

1. Set the WiFi mode to “Station (STA)” or “STA+AP.”
2. Under “Station,” select “Scan.”
3. Choose a network from the list. The list shows SSID, signal strength, channel, and authentication type.
4. Enter the password and confirm. Leave the password blank for an open network.
5. Wait for the state to change to “Connected,” then confirm the new IP address.

Select “Disconnect” to end the current WiFi client connection.

### Configure the WiFi AP

1. Set the WiFi mode to “Access Point (AP)” or “STA+AP.”
2. Under “Hotspot,” select “Config.”
3. Enter the SSID. A blank password creates an open hotspot; a protected hotspot requires at least 8 characters.
4. Select a channel and enable “Hide SSID” if needed.
5. Select “Apply” and wait for the hotspot state to update.

Select “Devices” to view clients currently connected to the hotspot.

### Set the Hostname

Enter a new name in the “Hostname” section under “Network Services,” then select “Set.” The page shows the current hostname after it updates.

### View DHCP Clients

DHCP automatically assigns network addresses to connected devices. Select “Clients,” choose “WiFi AP” or “Ethernet,” and view the current leases. Use the refresh button to reload the list.

### Advanced Network Operations

#### Configure the NAT Gateway

NAT forwards network traffic between the device's network interfaces. Enable or disable NAT, then select “Save” to retain the setting. Check the WiFi and Ethernet status afterward.

#### Access the Upstream Network via the Application Computer

This operation uses the configured Application Computer to set up network access. On System, first switch USB to “Application Computer” and check the network cables. Its SSH host must use key authentication and have a verified host fingerprint. Ask a root user to check these settings using the Security Guide.

Obtain the sudo password for the SSH account on that host. This password authorizes system changes and may differ from the WebUI password.

1. Under “Upstream Network Access,” select “Access via Application Computer.”
2. Enter the Application Computer sudo password and select the access button. The password is used only for this run and is not saved; enter it again for a later run.
3. Wait for the operation to finish. Do not start it again while processing.
4. Access is confirmed only when the result reports both an internet connection and completed network configuration.
5. After closing the result window, select “View Result” to open it again. If it fails or the result is unconfirmed, read the reason and failure stage. Expand “Execution Log” for more detail. Check the password for a password error, or the cabling and upstream network if no internet connection is found.

If the host fingerprint is unconfirmed or has changed, ask a root user to verify the host's identity first. Do not keep retrying access or skip verification. Remote script output may remain in its original language; keep it for investigation if needed.

A failed status request does not mean the script has stopped. Use the available “Refresh Status” control to check the current run before deciding whether to try again.

## 7. File Management

Select “Files” in the top navigation to open “File Manager.”

The SD Card is removable storage, and SPIFFS is internal device file storage. Select “SD Card” or “SPIFFS” to switch locations. The path at the top shows your current folder. Select a folder name in the path to go back to it.

### Browse and Manage Files

- Select a folder name to open it.
- Select the download button beside a file to save it to the browser's download location.
- Select the rename button, enter a new name, and confirm.
- Select “New Folder,” enter a folder name, and create it.
- Select the refresh button to reload the current directory and storage state.

Sign in to browse or download files. Uploading, deleting, renaming, creating folders, and mounting or unmounting the SD Card require Admin or Root access. Use the relevant configuration page to manage protected settings.

### Upload Files

Files can only be uploaded to the SD Card, not SPIFFS. Confirm that the SD Card is mounted first.

1. Select “SD Card” and open the folder where you want to upload the files.
2. Select “Upload Files.”
3. Select one or more files, or drag files into the upload area.
4. Review the upload list and remove unwanted files.
5. Select “Upload” and wait for each file to show completion.

If file replacement is unconfirmed, check the destination file and the retained copy. Keep temporary files until you have confirmed recovery. Check the files before deciding whether to upload again.

After you upload a `.tscfg` package, the page may show the verification result. “Verified” means the package passed the check. This version cannot apply a generic package in one step. Import supported packages from the relevant configuration page.

Give rule packages to a root user to import on Automation. Ordinary file upload is not a substitute for rule import. See the Security Guide for source and signature guidance for other packages.

### Batch Operations

After selecting files or folders, the batch toolbar appears.

- “Batch Download” downloads selected files. Folders are not included.
- “Batch Delete” deletes selected files and folders.
- “Clear Selection” clears the current selection.

### Delete a File or Folder

Deletion cannot be undone in the WebUI. Deleting a folder also deletes all of its contents. Confirm the name and path before selecting “Delete” or “Batch Delete” and approving the prompt.

Files managed by Automation are protected. Uploading or overwriting files in `/sdcard/config/automation`, or deleting or renaming that folder or a parent containing it, may be refused. If the message says that Automation manages the file, ask a root user to use the configuration pages. Do not use Terminal to bypass the restriction.

### Mount and Unmount the SD Card

Unmounting makes SD files temporarily unavailable. Finish uploads, downloads, and other file operations, then select “Unmount SD.”

Unmounting or replacing the card may switch Automation to its internal emergency configuration. That copy may be older, and enabled automatic rules may still run. Without a usable copy, Automation may be unavailable. Ask a root user to confirm that unmounting is safe. Card-based images, fonts, and logs become unavailable.

When the SD Card is not mounted, the page shows “Mount SD.” Select it, wait for the state to change to “Mounted,” then open the SD Card directory again.

Mounting the card does not mean Automation has switched to its configuration. After reinserting a card, a root user must choose which configuration to use. Nothing is overwritten or merged automatically.

## 8. OTA Updates

On the “System” page, select “OTA Update” in the “Network & Time” section to open “Firmware Upgrade.”

The device reboots during an update, temporarily disconnecting the WebUI. Save active work and keep device power stable before starting. Do not power off the device while update progress is incomplete.

### Choose an Upgrade Method

Back up your settings and important files. Then check which storage layout the device uses.

- If the device uses the layout introduced in 0.6.3, follow the release instructions to upgrade to 0.7.0 through the WebUI. Use `TianshanOS.bin` and `www.bin` from the same release.
- If the device still uses an older layout, such as the one in 0.6.2, ask the device administrator or provider to follow the instructions in the 0.7.0 USB / serial upgrade package. A WebUI update cannot migrate that layout.
- If the layout is unknown or the device runs custom firmware, ask the device provider to confirm the upgrade method.

### First Upgrade from an Older Storage Layout

The serial upgrade tool preserves the keys and SD Card. The device may read or migrate existing settings on first startup. If your delivery instructions require you to clear old configuration and configure again, ask the device administrator or provider to follow those instructions. Do not erase the whole flash or use an old partition table.

Keep power connected during the upgrade and first startup. Afterward, check login, networking, fans, lighting, SSH hosts, and Automation rules. Review rules before testing any task that controls power, restarts a device, or runs remote commands.

The matched package updates both application slots. Do not assume that the other slot still contains the old version. If the root password is lost, use only a recovery method confirmed by the provider to match the 0.6.3 layout. Do not flash an old password-reset image.

The web update methods below apply only to versions the publisher has approved for OTA. They do not replace the first layout upgrade.

### Check for Updates from an OTA Server

1. Check “Current Version.” Two devices showing 0.6.3 can run different builds. Check the full version, build time, and release instructions.
2. The default server in 0.7.0 is `https://ota.rminte.com`. When upgrading from an older version, check the address against the release instructions. To use a server supplied by your administrator, enter it in “OTA Server” and select “Save.” In 0.7.0, clearing the field and saving restores the default.
3. Select “Check Update.”
4. The page reports “Update Available,” “Already up to date,” an older server version, or an error.
5. Confirm the target version, then select “Upgrade Now” or the upgrade control shown by the page.
6. Wait for download, installation, and reboot to finish. To cancel, use the “Abort” button when it is available. Not every stage supports cancellation.
7. Wait for the page to confirm the firmware after the upgrade. Reconnect to the WebUI and check “Current Version” and device status.

“Upgrade Progress” shows the current stage in its own section. A 100% reading or a message that files were written does not confirm a completed restart and version check. If the result is unconfirmed or the running firmware differs from the target, keep the message and check the current version. Do not repeat the upgrade without checking. Ask a root user or the provider to investigate if needed.

When “Also upgrade www” is enabled, the firmware and WebUI are updated in sequence. Use matched firmware and WebUI resources from the same release. If the old interface remains after upgrading, force-refresh the browser and check the version and page again.

If the firmware was written but the WebUI update failed, check that the matching `www.bin` is available. If the page offers “Retry WebUI upgrade,” use it to continue the WebUI update.

### Manual Upgrade

Expand “Manual Upgrade” and choose one of these methods:

- “Upgrade from URL”: Enter the firmware URL, set “Also upgrade www” according to the release instructions, then select “Upgrade.” Here, www refers to the device’s web-interface resources.
- “Upgrade from SD Card”: Enter a firmware path such as `/sdcard/firmware.bin`. If “Also upgrade www” is enabled, ensure that `www.bin` from the same release is in that directory.

For an upgrade from a URL, “Skip certificate check” skips verification of the HTTPS server certificate. This removes the certificate check used to confirm the download server’s identity. Leave it unchecked for routine updates. If you see a certificate error, ask your administrator to check the server address and certificate.

### Partition Management and Rollback

Sign in to view the running partition and other available partitions under “Partition Management.”

- “Mark Valid” confirms the running version and disables automatic rollback protection for that version. Use it after confirming that the current version operates correctly.
- “Rollback to This Version” selects another bootable version and switches through a reboot. Rollback interrupts current services. Confirm the target version and data compatibility first.

After the operation and reboot complete, reopen the WebUI and verify the current version and device state.

Version 0.6.3 changes configuration storage and the device partition layout. Do not return directly to incompatible old firmware. If a downgrade is needed, ask the device provider to confirm a complete firmware, layout, and configuration recovery procedure.

Rollback does not restore the old configuration format or guarantee that old rules will work.

## 9. Security Management Entry

Select “Security” in the top navigation. See the TianshanOS Security Guide for steps on SSH keys, remote hosts, host fingerprints, HTTPS certificates, configuration packages, and account management.

Root can expand “Account Security” on the “Security” page to manage passwords. Changing the Root password signs out Root. Setting or resetting the Admin password signs out Admin. The current Root login stays active.

### Failed or Unconfirmed Operations

If a page fails to load, select “Retry.” If you just submitted an operation, check its result after the page reloads before repeating it.

A red field error tells you what to correct. Fix it, then save. A cleared error mark does not confirm a successful save; check the message and list.

Check which operation failed, then read the reason and next step. If the message gives no reason, do not guess.

Select “Details” when available. Select “Hide” to hide the details. If a × button is shown, select it to dismiss the message. When asking for help, keep a record of the message and details for a root user to check.

If a message or its details are long, scroll within that area to read the full content before deciding what to do next.

If the result is unconfirmed, refresh and check the device, file, or task state. A timeout or lost connection does not mean the operation failed to run. Do not immediately repeat power, delete, task-start, or upgrade operations. Ask a root user to investigate if the result remains unclear.

Check successful, failed, and unconfirmed batch results separately. Confirm saved files in the browser’s download list.
