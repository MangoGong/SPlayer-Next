import { MeshGradientRenderer } from "@applemusic-like-lyrics/core";

/** 无折叠 4x4 双三次 Hermite 网格维度 */
const GRID_SIZE = 4;
/** 网格单元步长（NDC [-1, 1] 区间等分为 3 格） */
const CELL_STEP = 2 / (GRID_SIZE - 1);
/** 内部控制点最大偏移比例（远小于 0.5 防止邻点交叉） */
const MAX_OFFSET_RATIO = 0.18;
/** 内部控制点切线最大旋转角度（弧度，约 20 度） */
const MAX_TANGENT_ROT_RAD = (20 * Math.PI) / 180;
/** 内部控制点切线长度缩放区间 */
const TANGENT_SCALE_MIN = 0.85;
const TANGENT_SCALE_MAX = 1.15;

/**
 * 生成指定区间内的均匀随机数
 * @param min - 下界
 * @param max - 上界
 * @returns 随机数
 */
const randomRange = (min: number, max: number): number => min + Math.random() * (max - min);

/**
 * 无自交折痕的 Mesh 流体背景渲染器
 * 上游 MeshGradientRenderer 的部分预设及随机控制点切线过长/转角过大，会导致二维双三次曲面自交折叠，
 * 在关闭混合的 FBO 绘制下形成生硬的弧形硬切边。此类在加载封面后将控制点重置为雅可比行列式恒正的
 * 柔顺 4x4 网格，在保留流体波纹与色彩流动的同时彻底消除硬折痕
 */
export class SmoothMeshGradientRenderer extends MeshGradientRenderer {
  /**
   * 加载专辑封面并重建无折叠控制点网格
   * @param albumSource - 封面 URL 或图像元素
   * @param isVideo - 是否为视频封面
   */
  override async setAlbum(
    albumSource?: string | HTMLImageElement | HTMLVideoElement,
    isVideo?: boolean,
  ): Promise<void> {
    await super.setAlbum(albumSource, isVideo);
    if (!albumSource || (typeof albumSource === "string" && albumSource.trim().length === 0)) {
      return;
    }
    this.applySmoothControlPoints();
  }

  /**
   * 将当前最新网格替换为数学上无自交折叠的柔和有机控制点布局
   */
  private applySmoothControlPoints(): void {
    if (!this.getControlPoint(0, 0)) return;

    this.resizeControlPoints(GRID_SIZE, GRID_SIZE);

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const point = this.getControlPoint(x, y);
        if (!point) continue;

        const baseX = (x / (GRID_SIZE - 1)) * 2 - 1;
        const baseY = (y / (GRID_SIZE - 1)) * 2 - 1;
        const isBorder = x === 0 || x === GRID_SIZE - 1 || y === 0 || y === GRID_SIZE - 1;

        if (isBorder) {
          point.location.x = baseX;
          point.location.y = baseY;
          point.uRot = 0;
          point.vRot = 0;
          point.uScale = CELL_STEP;
          point.vScale = CELL_STEP;
        } else {
          const maxOffset = CELL_STEP * MAX_OFFSET_RATIO;
          point.location.x = baseX + randomRange(-maxOffset, maxOffset);
          point.location.y = baseY + randomRange(-maxOffset, maxOffset);
          point.uRot = randomRange(-MAX_TANGENT_ROT_RAD, MAX_TANGENT_ROT_RAD);
          point.vRot = randomRange(-MAX_TANGENT_ROT_RAD, MAX_TANGENT_ROT_RAD);
          point.uScale = CELL_STEP * randomRange(TANGENT_SCALE_MIN, TANGENT_SCALE_MAX);
          point.vScale = CELL_STEP * randomRange(TANGENT_SCALE_MIN, TANGENT_SCALE_MAX);
        }
      }
    }

    // 触发内部 BHPMesh.updateMesh() 将新控制点同步到 GPU 顶点缓冲
    this.setWireFrame(false);
  }
}
