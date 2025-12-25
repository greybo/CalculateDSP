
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

export enum FillingType {
  SHELF = 'SHELF',
  DRAWER = 'DRAWER',
  PARTITION = 'PARTITION'
}

export interface CutDetail {
  name: string;
  width: number;
  height: number;
  quantity: number;
  area: number; // in m2
}

export interface FillingElement {
  id: string;
  type: FillingType;
  name: string;
  width: number;
  height: number;
  depth: number;
  position: number; // position from bottom/left in mm
  quantity: number;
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
  totalArea: number;
  filling?: FillingElement[]; // internal elements like shelves, drawers, partitions
}

export interface Project {
  id: string;
  name: string;
  thickness: number; // 16, 18, 25
  components: FurnitureComponent[];
}

export type Language = 'uk' | 'en';
