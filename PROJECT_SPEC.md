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

### 透件（50% 不透明度）与深度拾取

入口：在零件列表勾选零件的透件开关，使其以 50% 不透明度显示，其余零件保持不透明；可一键清除全部透件。

成功：每条视线对一个透件只按其最靠前的可见表面叠色一次；同一零件的前后壁、三角面分片或剖切封口不得重复叠色。多个透件按该处真实远近由后向前依次叠色，完全等深时按零件表原始次序；被更近不透明面挡住的透件不显色。普通点击优先选实际可见的不透明件，只看见透件时选最近的透件；按住 Shift 点击同一点优先选前方最近的可见透件，没有透件时退回普通点击。隐藏线与空背景不接管选择。

异常与边界：隐藏的零件即使标记透件也不参与；改剖位、投影或分解倍率后按新画面的前后关系拾取；清除全部透件后，画面与点选结果恢复为原不透明状态。

约束：透件不得写入深度缓冲与零件标识缓冲，遮挡判定与拾取均以不透明深度为准。


## 模块所有权

- **零件及闭合网格**：`src/geo/assembly.js`、`src/geo/box.js`、`src/geo/tube.js`。
- **实例位置及空间向量**：`src/geo/transform.js`、`src/geo/vector.js`、`src/geo/plane.js`。
- **裁切、面法向与特征边**：`src/geo/clip-edge.js`、`src/geo/clip-face.js`、`src/geo/cut-part.js`、`src/geo/face-normal.js`、`src/geo/features.js`。
- **切线组环与净面积**：`src/geo/area.js`、`src/geo/cut-loops.js`。
- **正交投影、填充和样式**：`src/render/camera.js`、`src/render/face-fill.js`、`src/render/spans.js`、`src/render/appearance.js`。
- **深度、线段和拾取**：`src/render/buffer.js`、`src/render/line-raster.js`、`src/render/pick.js`。
- **画稿、标尺与导出**：`src/render/drawing.js`、`src/view/canvas-export.js`、`src/view/draw-surface.js`、`src/view/scale.js`、`src/view/section-report.js`。
- **视图调度和控制**：`src/app.js`、`src/view/controls.js`、`src/view/part-list.js`、`src/view/pointer.js`、`src/view/studio-state.js`、`src/view/view-queue.js`。

静态入口为 `index.html`，界面状态只保存在当前标签页中，刷新后重新初始化。没有公开网络接口。测试套件暂缓，运行合同声明的是生产入口的限时核对。
