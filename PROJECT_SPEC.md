# 剖装阅图台 · 基线规格

## 用户和边界

面向需要对内置装配体的结构和孔洞进行检查的工程阅图者。只处理内置闭合三角网格和轴向剖面；不导入 CAD 文件。Canvas 2D 输出的是工程投影，不是可绕透视场景或可用于制造的尺寸图。

## 领域对象

- 装配体
- 零件
- 三角网格
- 剖平面
- 截面闭环
- 投影
- 深度和零件标识
- 图纸
- 显隐选择

## 已实现流程

### 闭环剖切与面积读数

入口：开启 Z 剖并正对剖位查看。

成功：空心法兰座显示两环及非零净面积。异常与边界：剖到网格外时不伪造截面。

约束：外环与内孔应共同参与净面积和封口。复验：.project-runtime.json → workflow_checks → section。

### 深度拾取与显隐

入口：点击图纸中心，隐藏所选件。

成功：中心选中定位轴，隐藏后不允许再选它。异常与边界：空背景不产生伪零件。

约束：拾取应与深度可见性一致，不由隐藏线接管。复验：.project-runtime.json → workflow_checks → pick。

### 分解、遮挡线与图纸

入口：切换线型或分解倍率，再导出 PNG。

成功：投影有变化，但读数和画稿用同一装配状态。异常与边界：关闭剖切使用普通投影，不保留旧面积。

约束：只改线型不应改几何读数；分解引起的视图变化应重算。复验：.project-runtime.json → workflow_checks → sheet。

### 圆件近看模式

入口：勾选控制栏「圆件近看」（`roundClose`，默认开启于界面；`drawAssembly` 选项缺省为关闭以保持原核对路径），在对中联轴节俯视放大定位环孔口。

成功：内置圆管、圆环和实心轴（`src/geo/tube.js` 带出的 `round` 描述）按原始外径、孔径与端面位置以解析理想圆件成图；正对或斜看孔口时曲边不经多边形逼近，像素中心取样与理想投影一致；侧壁按解析法向周向平顺受光，端面/侧壁真折角保留精确棱线；检测底座等 `box` 非圆件仍走原网格画法。点击以指针落入像素的中心取样，`pickPart` 直接读同一帧 `ids`：离理想孔缘/料边超过半个画布像素时归属与理想圆件同侧，半像素边带内按该像素实际成图归属；棱线只改颜色不改标识，隐藏线不算实料；前后遮挡仍由深度缓冲决定。剖开（含 X/Y/Z 轴与反向）时外缘、孔缘、截口、点选共用同一解析图；分解与改剖位平移圆件描述后按当前装配成图。截面积与环数始终由原工程三角网格剖切计算，不随缩放或模式开关变化。取消勾选（或传 `roundClose:false`）即恢复原三角网格画法与点选。

约束：圆件解析渲染只替换圆件的填充与棱线，不替换 `cutPart` 统计；非圆件路径与关闭模式时的全部输出保持原行为。

## 模块所有权

- **零件及闭合网格**：`src/geo/assembly.js`、`src/geo/box.js`、`src/geo/tube.js`。
- **实例位置及空间向量**：`src/geo/transform.js`、`src/geo/vector.js`、`src/geo/plane.js`。
- **裁切、面法向与特征边**：`src/geo/clip-edge.js`、`src/geo/clip-face.js`、`src/geo/cut-part.js`、`src/geo/face-normal.js`、`src/geo/features.js`。
- **切线组环与净面积**：`src/geo/area.js`、`src/geo/cut-loops.js`。
- **正交投影、填充和样式**：`src/render/camera.js`、`src/render/face-fill.js`、`src/render/spans.js`、`src/render/appearance.js`、`src/render/round-close.js`。
- **深度、线段和拾取**：`src/render/buffer.js`、`src/render/line-raster.js`、`src/render/pick.js`。
- **画稿、标尺与导出**：`src/render/drawing.js`、`src/view/canvas-export.js`、`src/view/draw-surface.js`、`src/view/scale.js`、`src/view/section-report.js`。
- **视图调度和控制**：`src/app.js`、`src/view/controls.js`、`src/view/part-list.js`、`src/view/pointer.js`、`src/view/studio-state.js`、`src/view/view-queue.js`。

静态入口为 `index.html`，界面状态只保存在当前标签页中，刷新后重新初始化。没有公开网络接口。测试套件暂缓，运行合同声明的是生产入口的限时核对。
