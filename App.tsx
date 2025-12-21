
import React, { useState, useEffect, useMemo } from 'react';
import { Project, ComponentType, JointType, Language, FurnitureComponent } from './types';
import { useI18n } from './i18n';
import { calculateComponentDetails, calculateProjectTotalArea } from './calculator';
import { 
  Plus, Trash2, ChevronRight, ArrowLeft, 
  Printer, Layers, Package, Ruler, Globe, Edit2
} from 'lucide-react';

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('uk');
  const t = useI18n(lang);

  // Persistence logic
  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem('furniture_projects');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('furniture_projects', JSON.stringify(projects));
  }, [projects]);

  // Navigation & Edit state
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeComponentId, setActiveComponentId] = useState<string | null>(null);
  
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isComponentModalOpen, setIsComponentModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editingComponent, setEditingComponent] = useState<FurnitureComponent | null>(null);

  // Derived state
  const activeProject = useMemo(() => 
    projects.find(p => p.id === activeProjectId) || null
  , [projects, activeProjectId]);

  const activeComponent = useMemo(() => 
    activeProject?.components.find(c => c.id === activeComponentId) || null
  , [activeProject, activeComponentId]);

  const globalTotalArea = useMemo(() => 
    projects.reduce((sum, p) => sum + calculateProjectTotalArea(p), 0).toFixed(2)
  , [projects]);

  // Handlers - Projects
  const saveProject = (name: string, thickness: number) => {
    if (editingProject) {
      // Update existing project and recalculate all its components with new thickness
      const updatedProjects = projects.map(p => {
        if (p.id === editingProject.id) {
          const updatedComponents = p.components.map(c => 
            calculateComponentDetails(c.type, c.name, c.params, thickness)
          );
          return { ...p, name, thickness, components: updatedComponents };
        }
        return p;
      });
      setProjects(updatedProjects);
    } else {
      const newProject: Project = {
        id: crypto.randomUUID(),
        name,
        thickness,
        components: []
      };
      setProjects([...projects, newProject]);
    }
    closeProjectModal();
  };

  const deleteProject = (id: string) => {
    if (window.confirm(t('confirmDelete'))) {
      setProjects(projects.filter(p => p.id !== id));
      if (activeProjectId === id) setActiveProjectId(null);
    }
  };

  const openEditProject = (p: Project) => {
    setEditingProject(p);
    setIsProjectModalOpen(true);
  };

  const closeProjectModal = () => {
    setIsProjectModalOpen(false);
    setEditingProject(null);
  };

  // Handlers - Components
  const saveComponent = (type: ComponentType, name: string, params: FurnitureComponent['params']) => {
    if (!activeProject) return;
    
    const calculated = calculateComponentDetails(type, name, params, activeProject.thickness);
    
    const updatedProjects = projects.map(p => {
      if (p.id === activeProject.id) {
        if (editingComponent) {
          return {
            ...p,
            components: p.components.map(c => c.id === editingComponent.id ? { ...calculated, id: c.id } : c)
          };
        } else {
          return { ...p, components: [...p.components, calculated] };
        }
      }
      return p;
    });
    
    setProjects(updatedProjects);
    closeComponentModal();
  };

  const deleteComponent = (compId: string) => {
    if (!activeProject || !window.confirm(t('confirmDelete'))) return;
    const updatedProjects = projects.map(p => {
      if (p.id === activeProject.id) {
        return { ...p, components: p.components.filter(c => c.id !== compId) };
      }
      return p;
    });
    setProjects(updatedProjects);
  };

  const openEditComponent = (c: FurnitureComponent) => {
    setEditingComponent(c);
    setIsComponentModalOpen(true);
  };

  const closeComponentModal = () => {
    setIsComponentModalOpen(false);
    setEditingComponent(null);
  };

  const toggleLang = () => setLang(l => l === 'uk' ? 'en' : 'uk');

  // View Switching
  if (activeComponent) {
    return (
      <DetailView 
        component={activeComponent} 
        onBack={() => setActiveComponentId(null)} 
        t={t} 
        thickness={activeProject?.thickness || 16}
      />
    );
  }

  if (activeProject) {
    return (
      <ProjectDashboard 
        project={activeProject} 
        onBack={() => setActiveProjectId(null)} 
        onAddComponent={() => setIsComponentModalOpen(true)}
        onSelectComponent={(id) => setActiveComponentId(id)}
        onDeleteComponent={deleteComponent}
        onEditComponent={openEditComponent}
        t={t}
        isModalOpen={isComponentModalOpen}
        onCloseModal={closeComponentModal}
        onSubmitComponent={saveComponent}
        editingComponent={editingComponent}
      />
    );
  }

  return (
    <div className="max-w-xl mx-auto min-h-screen pb-24 relative px-4 pt-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">{t('projects')}</h1>
          <p className="text-emerald-600 font-semibold">{t('totalArea')}: {globalTotalArea} m²</p>
        </div>
        <button 
          onClick={toggleLang}
          className="p-3 rounded-2xl bg-white shadow-sm border border-slate-200 hover:bg-slate-50 transition-all active:scale-90"
        >
          <Globe className="w-5 h-5 text-slate-600" />
        </button>
      </header>

      <div className="space-y-4">
        {projects.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 font-medium">{t('noProjects')}</p>
          </div>
        ) : (
          projects.map(p => (
            <div 
              key={p.id}
              className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex justify-between items-center group hover:shadow-md transition-all active:scale-[0.98]"
              onClick={() => setActiveProjectId(p.id)}
            >
              <div className="flex-1">
                <h3 className="text-lg font-bold text-slate-800">{p.name}</h3>
                <div className="flex gap-2 mt-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-slate-100 text-slate-600 rounded-lg">
                    {p.thickness}mm
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg">
                    {calculateProjectTotalArea(p).toFixed(2)} m²
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={(e) => { e.stopPropagation(); openEditProject(p); }}
                  className="p-2 text-slate-400 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-colors"
                >
                  <Edit2 className="w-5 h-5" />
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); deleteProject(p.id); }}
                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
                <ChevronRight className="text-slate-300 ml-1" />
              </div>
            </div>
          ))
        )}
      </div>

      <button 
        onClick={() => setIsProjectModalOpen(true)}
        className="fixed bottom-8 right-8 w-16 h-16 bg-emerald-600 text-white rounded-2xl shadow-xl flex items-center justify-center hover:bg-emerald-700 hover:-translate-y-1 transition-all z-10 active:scale-95"
      >
        <Plus className="w-10 h-10" />
      </button>

      {isProjectModalOpen && (
        <ProjectFormModal 
          t={t} 
          onClose={closeProjectModal} 
          onSubmit={saveProject}
          initialData={editingProject}
        />
      )}
    </div>
  );
};

// --- View Components ---

const ProjectDashboard = ({ project, onBack, onAddComponent, onSelectComponent, onDeleteComponent, onEditComponent, t, isModalOpen, onCloseModal, onSubmitComponent, editingComponent }: any) => {
  return (
    <div className="max-w-xl mx-auto min-h-screen pb-24 px-4 pt-6">
      <button onClick={onBack} className="mb-6 flex items-center gap-2 text-slate-600 font-bold hover:text-slate-800 transition-colors">
        <ArrowLeft className="w-5 h-5" /> {t('back')}
      </button>

      <header className="mb-8 p-6 bg-white rounded-3xl shadow-sm border border-slate-100">
        <h1 className="text-3xl font-bold text-slate-800 tracking-tight">{project.name}</h1>
        <div className="flex gap-2 mt-3">
          <span className="bg-emerald-600 text-white px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-widest">
            {calculateProjectTotalArea(project).toFixed(2)} m²
          </span>
          <span className="bg-slate-800 text-white px-4 py-1.5 rounded-xl text-xs font-bold uppercase tracking-widest">
            {project.thickness}mm
          </span>
        </div>
      </header>

      <div className="space-y-4">
        {project.components.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
            <Layers className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 font-medium">{t('noComponents')}</p>
          </div>
        ) : (
          project.components.map((c: FurnitureComponent) => (
            <div 
              key={c.id}
              onClick={() => onSelectComponent(c.id)}
              className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex justify-between items-center hover:shadow-md transition-all active:scale-[0.98]"
            >
              <div>
                <h3 className="text-lg font-bold text-slate-800">{c.name}</h3>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest font-black mt-0.5">
                  {t(c.type as any)} • {c.params.width}x{c.params.height}x{c.params.depth}
                </p>
                <p className="text-emerald-600 text-sm font-bold mt-2">{c.totalArea.toFixed(3)} m²</p>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={(e) => { e.stopPropagation(); onEditComponent(c); }}
                  className="p-2 text-slate-300 hover:text-emerald-500 hover:bg-emerald-50 rounded-xl transition-colors"
                >
                  <Edit2 className="w-5 h-5" />
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); onDeleteComponent(c.id); }}
                  className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
                <ChevronRight className="text-slate-200 ml-1" />
              </div>
            </div>
          ))
        )}
      </div>

      <button 
        onClick={onAddComponent}
        className="fixed bottom-8 right-8 w-16 h-16 bg-emerald-600 text-white rounded-2xl shadow-xl flex items-center justify-center hover:bg-emerald-700 hover:-translate-y-1 transition-all active:scale-95"
      >
        <Plus className="w-10 h-10" />
      </button>

      {isModalOpen && (
        <ComponentFormModal 
          t={t} 
          onClose={onCloseModal} 
          onSubmit={onSubmitComponent} 
          initialData={editingComponent}
        />
      )}
    </div>
  );
};

const DetailView = ({ component, onBack, t, thickness }: any) => {
  return (
    <div className="max-w-xl mx-auto min-h-screen pb-24 px-4 pt-6 bg-slate-50">
      <div className="flex justify-between items-center mb-6 no-print">
        <button onClick={onBack} className="flex items-center gap-2 text-slate-600 font-bold hover:text-slate-800 transition-colors">
          <ArrowLeft className="w-5 h-5" /> {t('back')}
        </button>
        <button 
          onClick={() => window.print()}
          className="bg-slate-800 text-white px-5 py-2.5 rounded-2xl flex items-center gap-2 shadow-lg font-bold hover:bg-slate-900 transition-all active:scale-95"
        >
          <Printer className="w-5 h-5" /> {t('print')}
        </button>
      </div>

      <header className="mb-8 p-8 bg-white rounded-3xl shadow-sm border border-slate-100">
        <h1 className="text-3xl font-black text-slate-800 tracking-tight leading-none">{component.name}</h1>
        <p className="text-slate-400 uppercase text-[10px] tracking-[0.2em] font-black mt-3">{t(component.type)}</p>
        
        <div className="grid grid-cols-3 gap-4 mt-8">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">{t('width')}</p>
            <p className="text-xl font-black text-slate-800 mt-1">{component.params.width}<span className="text-xs text-slate-400 ml-0.5">mm</span></p>
          </div>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">{t('height')}</p>
            <p className="text-xl font-black text-slate-800 mt-1">{component.params.height}<span className="text-xs text-slate-400 ml-0.5">mm</span></p>
          </div>
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-wider">{t('depth')}</p>
            <p className="text-xl font-black text-slate-800 mt-1">{component.params.depth}<span className="text-xs text-slate-400 ml-0.5">mm</span></p>
          </div>
        </div>
      </header>

      <section className="bg-white rounded-3xl shadow-md border border-slate-100 overflow-hidden">
        <div className="bg-slate-800 px-8 py-5 flex justify-between items-center text-white">
          <h2 className="font-black text-lg uppercase tracking-widest">{t('results')}</h2>
          <div className="flex flex-col items-end">
             <span className="text-emerald-400 font-black text-xl leading-none">{component.totalArea.toFixed(3)}</span>
             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">m² total</span>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('detailName')}</th>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('dimensions')}</th>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">{t('quantity')}</th>
                <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">{t('area')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {component.details.map((d: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-8 py-5 text-sm font-bold text-slate-700">{d.name}</td>
                  <td className="px-8 py-5 text-sm font-mono text-slate-500 font-medium whitespace-nowrap">
                    {Math.round(d.width)} <span className="text-slate-300">×</span> {Math.round(d.height)}
                  </td>
                  <td className="px-8 py-5 text-sm text-slate-900 font-black text-center">{d.quantity}</td>
                  <td className="px-8 py-5 text-sm text-emerald-600 font-black text-right">{d.area.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-10 p-5 bg-amber-50 rounded-2xl border border-amber-100 flex gap-4 items-start">
        <Ruler className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm text-amber-900 font-bold">Специфікація порізки</p>
          <p className="text-xs text-amber-700 mt-1 leading-relaxed">
            Розраховано для матеріалу товщиною {thickness} мм. Усі вказані розміри є розмірами готових деталей. 
            При замовленні порізки враховуйте напрям текстури (перший розмір зазвичай йде по текстурі).
          </p>
        </div>
      </div>
    </div>
  );
};

// --- Modals ---

const ProjectFormModal = ({ t, onClose, onSubmit, initialData }: any) => {
  const [name, setName] = useState(initialData?.name || '');
  const [thickness, setThickness] = useState(initialData?.thickness || 16);

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-md rounded-t-[2.5rem] sm:rounded-[2.5rem] p-8 animate-in slide-in-from-bottom duration-300 shadow-2xl">
        <h2 className="text-2xl font-black text-slate-800 mb-8 tracking-tight">
          {initialData ? t('edit') : t('addProject')}
        </h2>
        
        <div className="space-y-6">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">{t('projectName')}</label>
            <input 
              autoFocus
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-4 text-lg font-bold text-slate-700 focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all"
              placeholder="Напр. Кухня"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">{t('thickness')}</label>
            <div className="grid grid-cols-3 gap-3">
              {[16, 18, 25].map(v => (
                <button
                  key={v}
                  onClick={() => setThickness(v)}
                  className={`py-4 rounded-2xl border-2 font-black transition-all ${
                    thickness === v 
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700 shadow-sm shadow-emerald-100' 
                      : 'border-slate-50 bg-slate-50 text-slate-400 hover:border-slate-200'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-4 mt-10">
          <button 
            onClick={onClose}
            className="flex-1 py-4 text-slate-400 font-bold hover:text-slate-600 transition-colors"
          >
            {t('cancel')}
          </button>
          <button 
            onClick={() => name && onSubmit(name, thickness)}
            disabled={!name}
            className="flex-1 py-4 bg-emerald-600 text-white font-black rounded-2xl shadow-xl shadow-emerald-200 hover:bg-emerald-700 disabled:opacity-50 disabled:shadow-none transition-all active:scale-95"
          >
            {t('save')}
          </button>
        </div>
      </div>
    </div>
  );
};

const ComponentFormModal = ({ t, onClose, onSubmit, initialData }: any) => {
  const [type, setType] = useState<ComponentType>(initialData?.type || ComponentType.TUMBA);
  const [name, setName] = useState(initialData?.name || '');
  const [w, setW] = useState<number>(initialData?.params.width || 0);
  const [h, setH] = useState<number>(initialData?.params.height || 0);
  const [d, setD] = useState<number>(initialData?.params.depth || 0);
  const [qty, setQty] = useState<number>(initialData?.params.quantity || 1);
  const [joint, setJoint] = useState<JointType>(initialData?.params.jointType || JointType.SIDES_BETWEEN);
  const [slide, setSlide] = useState<number>(initialData?.params.slideThickness || 13);
  const [offset, setOffset] = useState<number>(initialData?.params.backOffset || 10);

  const handleSubmit = () => {
    if (!name || !w || !h || (type !== ComponentType.DETAIL && type !== ComponentType.POLYCHKA && !d)) return;
    onSubmit(type, name, {
      width: w,
      height: h,
      depth: d || 0,
      quantity: qty,
      jointType: joint,
      slideThickness: slide,
      backOffset: offset
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg max-h-[95vh] overflow-y-auto rounded-[2.5rem] p-8 shadow-2xl scrollbar-hide">
        <h2 className="text-2xl font-black text-slate-800 mb-8 tracking-tight">
          {initialData ? t('edit') : t('addComponent')}
        </h2>
        
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {[ComponentType.TUMBA, ComponentType.POLYCHKA, ComponentType.SHUKHLIADA, ComponentType.DETAIL].map(ct => (
              <button
                key={ct}
                onClick={() => setType(ct)}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                  type === ct 
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700' 
                    : 'border-slate-50 bg-slate-50 text-slate-400 hover:border-slate-200'
                }`}
              >
                {t(ct as any)}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Назва</label>
            <input 
              autoFocus
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-3 font-bold text-slate-700 outline-none focus:border-emerald-500 transition-all"
              placeholder="Напр. Нижній модуль"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <InputField label={t('width')} value={w} onChange={setW} />
            <InputField label={t('height')} value={h} onChange={setH} />
            <InputField label={t('depth')} value={d} onChange={setD} disabled={type === ComponentType.DETAIL} />
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{t('quantity')}</label>
            <input type="number" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-5 py-3 font-bold text-slate-700 outline-none" value={qty || ''} onChange={e => setQty(Number(e.target.value))} />
          </div>

          {type === ComponentType.TUMBA && (
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">{t('joint')}</label>
              <div className="space-y-2">
                {[JointType.SIDES_BETWEEN, JointType.TOP_BOTTOM_BETWEEN, JointType.MIXED, JointType.KITCHEN_SLATS].map(jt => (
                  <button
                    key={jt}
                    onClick={() => setJoint(jt)}
                    className={`w-full text-left px-5 py-3.5 rounded-2xl border-2 text-xs font-bold transition-all ${
                      joint === jt 
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700' 
                        : 'border-slate-50 bg-slate-50 text-slate-500'
                    }`}
                  >
                    {t(jt as any)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {type === ComponentType.SHUKHLIADA && (
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{t('slideThickness')}</label>
                <input type="number" className="w-full bg-white border-2 border-slate-100 rounded-xl px-4 py-2 font-bold text-slate-700 outline-none" value={slide} onChange={e => setSlide(Number(e.target.value))} />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{t('backOffset')}</label>
                <input type="number" className="w-full bg-white border-2 border-slate-100 rounded-xl px-4 py-2 font-bold text-slate-700 outline-none" value={offset} onChange={e => setOffset(Number(e.target.value))} />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-4 mt-10">
          <button 
            onClick={onClose}
            className="flex-1 py-4 text-slate-400 font-bold"
          >
            {t('cancel')}
          </button>
          <button 
            onClick={handleSubmit}
            className="flex-1 py-4 bg-emerald-600 text-white font-black rounded-2xl shadow-xl shadow-emerald-100 hover:bg-emerald-700 transition-all active:scale-95"
          >
            {t('calculate')}
          </button>
        </div>
      </div>
    </div>
  );
};

const InputField = ({ label, value, onChange, disabled }: any) => (
  <div>
    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">{label}</label>
    <input 
      type="number" 
      disabled={disabled}
      className={`w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-3 font-bold text-slate-700 outline-none transition-opacity ${disabled ? 'opacity-30' : 'opacity-100'}`} 
      value={value || ''} 
      onChange={e => onChange(Number(e.target.value))} 
    />
  </div>
);

export default App;
