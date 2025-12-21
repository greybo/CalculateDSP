
export enum ComponentType {
  TUMBA = 'TUMBA',
  POLYCHKA = 'POLYCHKA',
  SHUKHLIADA = 'SHUKHLIADA',
  DETAIL = 'DETAIL'
}

export enum JointType {
  SIDES_BETWEEN = 'SIDES_BETWEEN', // Top/Bottom are full width
  TOP_BOTTOM_BETWEEN = 'TOP_BOTTOM_BETWEEN', // Sides are full height
  MIXED = 'MIXED', // Top inset, Bottom overlay
  KITCHEN_SLATS = 'KITCHEN_SLATS' // Sides full height, top has 2 slats
}

export interface CutDetail {
  name: string;
  width: number;
  height: number;
  quantity: number;
  area: number; // in m2
}

export interface FurnitureComponent {
  id: string;
  type: ComponentType;
  name: string;
  params: {
    height: number;
    width: number;
    depth: number;
    quantity: number;
    jointType?: JointType;
    slideThickness?: number; // for drawers
    backOffset?: number; // for drawers
  };
  details: CutDetail[];
  subComponents?: FurnitureComponent[];
  totalArea: number;
}

export interface Project {
  id: string;
  name: string;
  thickness: number; // 16, 18, 25
  components: FurnitureComponent[];
}

export type Language = 'uk' | 'en';
