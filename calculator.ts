
import { ComponentType, JointType, FurnitureComponent, CutDetail, Project } from './types';

export const calculateComponentDetails = (
  type: ComponentType,
  name: string,
  params: FurnitureComponent['params'],
  thickness: number,
  isSubComponent: boolean = false
): FurnitureComponent => {
  const { height, width, depth, quantity, jointType, slideThickness = 0, backOffset = 0 } = params;
  let details: CutDetail[] = [];

  switch (type) {
    case ComponentType.TUMBA:
      if (jointType === JointType.SIDES_BETWEEN) {
        details.push({ name: 'Боковина', height: height - 2 * thickness, width: depth, quantity: 2 * quantity, area: 0 });
        details.push({ name: 'Кришка/Дно', height: width, width: depth, quantity: 2 * quantity, area: 0 });
      } else if (jointType === JointType.TOP_BOTTOM_BETWEEN) {
        details.push({ name: 'Боковина', height: height, width: depth, quantity: 2 * quantity, area: 0 });
        details.push({ name: 'Кришка/Дно', height: width - 2 * thickness, width: depth, quantity: 2 * quantity, area: 0 });
      } else if (jointType === JointType.MIXED) {
        details.push({ name: 'Боковина', height: height - thickness, width: depth, quantity: 2 * quantity, area: 0 });
        details.push({ name: 'Верхня кришка', height: width - 2 * thickness, width: depth, quantity: 1 * quantity, area: 0 });
        details.push({ name: 'Дно', height: width, width: depth, quantity: 1 * quantity, area: 0 });
      } else if (jointType === JointType.KITCHEN_SLATS) {
        details.push({ name: 'Боковина', height: height, width: depth, quantity: 2 * quantity, area: 0 });
        details.push({ name: 'Дно', height: width - 2 * thickness, width: depth, quantity: 1 * quantity, area: 0 });
        details.push({ name: 'Планка', height: width - 2 * thickness, width: 100, quantity: 2 * quantity, area: 0 });
      }
      break;

    case ComponentType.POLYCHKA:
      // Shelf width is always Cabinet Width - 2 * thickness
      details.push({ 
        name: isSubComponent ? 'Внутрішня поличка' : 'Поличка', 
        height: depth, 
        width: width - 2 * thickness, 
        quantity: quantity, 
        area: 0 
      });
      break;

    case ComponentType.SHUKHLIADA:
      // Internal width for drawer is Cabinet Width - 2 * thickness
      const innerWidth = width - 2 * thickness;
      const boxWidth = innerWidth - (2 * slideThickness);
      const boxDepth = depth - backOffset;
      details.push({ name: 'Боковина шухляди', height: boxDepth, width: height, quantity: 2 * quantity, area: 0 });
      details.push({ name: 'Перед/Зад шухляди', height: boxWidth - (2 * thickness), width: height, quantity: 2 * quantity, area: 0 });
      break;

    case ComponentType.DETAIL:
      details.push({ name: 'Довільна деталь', height: height, width: width, quantity: quantity, area: 0 });
      break;
  }

  // Area calculation
  details = details.map(d => ({
    ...d,
    area: (d.width * d.height * d.quantity) / 1000000
  }));

  const totalArea = details.reduce((sum, d) => sum + d.area, 0);

  return {
    id: crypto.randomUUID(),
    type,
    name,
    params,
    details,
    totalArea
  };
};

export const calculateProjectTotalArea = (project: Project): number => {
  return project.components.reduce((sum, comp) => {
    const subArea = comp.subComponents?.reduce((s, sub) => s + sub.totalArea, 0) || 0;
    return sum + comp.totalArea + subArea;
  }, 0);
};
