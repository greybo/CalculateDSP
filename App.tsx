
import React, { useState, useEffect, useMemo } from 'react';
import { Project, ComponentType, JointType, Language, FurnitureComponent } from './types';
import { useI18n } from './i18n';
import { calculateComponentDetails, calculateProjectTotalArea } from './calculator';
import { 
  Plus, Trash2, ChevronRight, ArrowLeft, 
  Printer, Layers, Package, Ruler, Globe, Edit2, X
} from 'lucide-react';

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>('uk');
  const t = useI18n(lang);

  // Persistence logic
  const [projects, setProjects] = useState<Project[]>(() => {
    try {
      const saved = localStorage.getItem('furniture_projects');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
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
  const handleSaveProject = (name: string, thickness: number) => {
    if (editingProject) {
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
  const handleSaveComponent = (type: ComponentType, name: string, params: FurnitureComponent['params']) => {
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

  // Views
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
        onSubmitComponent={handleSaveComponent}
        editingComponent={editingComponent}
      />
    );
  }

  return (
    <div className="max-w-xl mx-auto min-h-screen pb-24 relative px-4 pt-6">
      <header className="flex justify-between items-center mb-8 no-print">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight leading-tight">{t('projects')}</h1>
          <p className="text-emerald-600 font-bold text-sm bg-emerald-50 px-3 py-1 rounded-full inline-block mt-2">
            Σ {globalTotalArea} m²
          </p>
        </div>
        <button 
          onClick={toggleLang}
          className="p-3 rounded-2xl bg-white shadow-sm border border-slate-200 hover:bg-slate-50 transition-all active:scale-90"
        >
          <Globe className="w-6 h-6 text-slate-600" />
        </button>
      </header>

      <div className="space-y-4">
        {projects.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-[2.5rem] border-2 border-dashed border-slate-200">
            <Package className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">{t('noProjects')}</p>
          </div>
        ) : (
          projects.map(p => (
            <div 
              key={p.id}
              className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex justify-between items-center group hover:shadow-lg hover:shadow-slate-200/50 transition-all active:scale-[0.98] cursor-pointer"
              onClick={() => setActiveProjectId(p.id)}
            >
              <div className="flex-1">
                <h3 className="text-xl font-black text-slate-800">{p.name}</h3>
                <div className="flex gap-2 mt-2">
                  <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-slate-100 text-slate-500 rounded-lg">
                    {p.thickness}mm
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-widest px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg">
                    {calculateProjectTotalArea(p).toFixed(2)} m²
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 no-print">
                <button 
                  onClick={(e) => { e.stopPropagation(); openEditProject(p); }}
                  className="p-3 text-slate-300 hover:text-emerald-500 hover:bg-emerald-50 rounded-2xl transition-colors"
                >
                  <Edit2 className="w-5 h-5" />
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); deleteProject(p.id); }}
                  className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-colors"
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
        onClick={() => setIsProjectModalOpen(true)}
        className="fixed bottom-8 right-8 w-16 h-16 bg-slate-900 text-white rounded-2xl shadow-2xl flex items-center justify-center hover:bg-black hover:-translate-y-1 transition-all z-10 active:scale-95 no-print"
      >
        <Plus className="w-10 h-10" />
      </button>

      {isProjectModalOpen && (
        <ProjectFormModal 
          t={t} 
          onClose={closeProjectModal} 
          onSubmit={handleSaveProject}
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
      <button onClick={onBack} className="mb-6 flex items-center gap-2 text-slate-500 font-black uppercase tracking-widest text-[10px] hover:text-slate-800 transition-colors no-print">
        <ArrowLeft className="w-4 h-4" /> {t('back')}
      </button>

      <header className="mb-8 p-8 bg-white rounded-[2.5rem] shadow-sm border border-slate-100 flex justify-between items-start">
        <div className="flex-1">
          <h1 className="text-3xl font-black text-slate-800 tracking-tight leading-none">{project.name}</h1>
          <div className="flex gap-2 mt-4">
            <span className="bg-emerald-600 text-white px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest">
              {calculateProjectTotalArea(project).toFixed(2)} m²
            </span>
            <span className="bg-slate-200 text-slate-700 px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest">
              {project.thickness}mm
            </span>
          </div>
        </div>
        <button 
          onClick={() => window.print()}
          className="bg-slate-900 text-white p-4 rounded-2xl shadow-lg hover:bg-black transition-all active:scale-95 no-print"
          title={t('print')}
        >
          <Printer className="w-6 h-6" />
        </button>
      </header>

      {/* Printable All-Components List */}
      <div className="hidden print:block space-y-10">
        <h2 className="text-2xl font-black border-b-2 border-slate-900 pb-2 mb-4">
          {project.name} - Повний список порізки
        </h2>
        {project.components.map((c: FurnitureComponent) => (
          <div key={c.id} className="page-break-inside-avoid">
            <h3 className="text-lg font-black bg-slate-100 px-4 py-2 rounded-lg mb-2 flex justify-between">
              <span>{c.name} ({t(c.type as any)})</span>
              <span className="text-sm">{c.totalArea.toFixed(3)} m²</span>
            </h3>
            <table className="w-full text-left text-sm border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-50">
                  <th className="border border-slate-200 px-3 py-2 font-bold uppercase tracking-widest text-[10px]">{t('detailName')}</th>
                  <th className="border border-slate-200 px-3 py-2 font-bold uppercase tracking-widest text-[10px]">{t('dimensions')}</th>
                  <th className="border border-slate-200 px-3 py-2 font-bold uppercase tracking-widest text-[10px] text-center">{t('quantity')}</th>
                  <th className="border border-slate-200 px-3 py-2 font-bold uppercase tracking-widest text-[10px] text-right">{t('area')}</th>
                </tr>
              </thead>
              <tbody>
                {c.details.map((d, i) => (
                  <tr key={i}>
                    <td className="border border-slate-200 px-3 py-2">{d.name}</td>
                    <td className="border border-slate-200 px-3 py-2 font-mono">{Math.round(d.width)} x {Math.round(d.height)}</td>
                    <td className="border border-slate-200 px-3 py-2 text-center font-bold">{d.quantity}</td>
                    <td className="border border-slate-200 px-3 py-2 text-right">{d.area.toFixed(3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
        <div className="mt-8 pt-4 border-t-2 border-slate-900 text-right">
          <p className="text-xl font-black">Загальна площа проекту: {calculateProjectTotalArea(project).toFixed(3)} m²</p>
          <p className="text-sm text-slate-500">Матеріал: ДСП {project.thickness}мм</p>
        </div>
      </div>

      <div className="space-y-4 no-print">
        {project.components.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-[2.5rem] border-2 border-dashed border-slate-100">
            <Layers className="w-16 h-16 text-slate-100 mx-auto mb-4" />
            <p className="text-slate-300 font-bold uppercase tracking-widest text-[10px]">{t('noComponents')}</p>
          </div>
        ) : (
          project.components.map((c: FurnitureComponent) => (
            <div 
              key={c.id}
              onClick={() => onSelectComponent(c.id)}
              className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex justify-between items-center hover:shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              <div>
                <h3 className="text-lg font-black text-slate-800">{c.name}</h3>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest font-black mt-1">
                  {t(c.type as any)} • {c.params.width}x{c.type === ComponentType.POLYCHKA ? c.params.depth : c.params.height}
                </p>
                <p className="text-emerald-600 text-sm font-black mt-3">{c.totalArea.toFixed(3)} m²</p>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={(e) => { e.stopPropagation(); onEditComponent(c); }}
                  className="p-3 text-slate-200 hover:text-emerald-500 hover:bg-emerald-50 rounded-2xl transition-colors"
                >
                  <Edit2 className="w-5 h-5" />
                </button>
                <button 
                  onClick={(e) => { e.stopPropagation(); onDeleteComponent(c.id); }}
                  className="p-3 text-slate-200 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
                <ChevronRight className="text-slate-100 ml-1" />
              </div>
            </div>
          ))
        )}
      </div>

      <button 
        onClick={onAddComponent}
        className="fixed bottom-8 right-8 w-16 h-16 bg-emerald-600 text-white rounded-2xl shadow-2xl flex items-center justify-center hover:bg-emerald-700 hover:-translate-y-1 transition-all active:scale-95 no-print"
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
        <button onClick={onBack} className="flex items-center gap-2 text-slate-500 font-black uppercase tracking-widest text-[10px] hover:text-slate-800">
          <ArrowLeft className="w-4 h-4" /> {t('back')}
        </button>
        <button 
          onClick={() => window.print()}
          className="bg-slate-900 text-white px-6 py-3 rounded-2xl flex items-center gap-2 shadow-xl font-black text-xs uppercase tracking-widest hover:bg-black transition-all active:scale-95"
        >
          <Printer className="w-4 h-4" /> {t('print')}
        </button>
      </div>

      <header className="mb-8 p-10 bg-white rounded-[2.5rem] shadow-sm border border-slate-100">
        <p className="text-slate-300 uppercase text-[10px] tracking-[0.3em] font-black mb-3">{t(component.type)}</p>
        <h1 className="text-4xl font-black text-slate-800 tracking-tighter leading-none">{component.name}</h1>
        
        <div className="grid grid-cols-3 gap-3 mt-10">
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{t('width')}</p>
            <p className="text-2xl font-black text-slate-800 mt-1">{component.params.width}<span className="text-[10px] ml-1 opacity-40 font-bold uppercase">mm</span></p>
          </div>
          <div className={`bg-slate-50 p-5 rounded-2xl border border-slate-100 ${component.type === ComponentType.POLYCHKA ? 'opacity-20' : ''}`}>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{t('height')}</p>
            <p className="text-2xl font-black text-slate-800 mt-1">{component.params.height}<span className="text-[10px] ml-1 opacity-40 font-bold uppercase">mm</span></p>
          </div>
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100">
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{t('depth')}</p>
            <p className="text-2xl font-black text-slate-800 mt-1">{component.params.depth}<span className="text-[10px] ml-1 opacity-40 font-bold uppercase">mm</span></p>
          </div>
        </div>
      </header>

      <section className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
        <div className="bg-slate-900 px-10 py-6 flex justify-between items-center text-white">
          <h2 className="font-black text-sm uppercase tracking-widest">{t('results')}</h2>
          <div className="text-right">
             <span className="text-emerald-400 font-black text-2xl leading-none">{component.totalArea.toFixed(3)}</span>
             <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter block">m² total</span>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('detailName')}</th>
                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('dimensions')}</th>
                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">{t('quantity')}</th>
                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">{t('area')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {component.details.map((d: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-10 py-6 text-sm font-black text-slate-700">{d.name}</td>
                  <td className="px-10 py-6 text-sm font-mono text-slate-400 font-bold whitespace-nowrap">
                    {Math.round(d.width)} <span className="mx-1 text-slate-200">×</span> {Math.round(d.height)}
                  </td>
                  <td className="px-10 py-6 text-sm text-slate-900 font-black text-center">{d.quantity}</td>
                  <td className="px-10 py-6 text-sm text-emerald-600 font-black text-right">{d.area.toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="mt-10 p-8 bg-amber-50 rounded-[2rem] border border-amber-100 flex gap-5 items-start">
        <div className="bg-amber-100 p-3 rounded-2xl">
            <Ruler className="w-6 h-6 text-amber-600" />
        </div>
        <div>
          <p className="text-sm text-amber-900 font-black uppercase tracking-widest">Специфікація деталювання</p>
          <p className="text-xs text-amber-700/80 mt-2 leading-relaxed font-medium">
            Матеріал: ДСП {thickness} мм. Всі розміри в міліметрах. <br/>
            Увага: Перший розмір деталі в таблиці вважається розміром по текстурі матеріалу.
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
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 no-print">
      <div className="bg-white w-full max-w-md rounded-t-[3rem] sm:rounded-[3rem] p-10 animate-in slide-in-from-bottom duration-300 shadow-2xl relative">
        <button onClick={onClose} className="absolute top-8 right-8 text-slate-300 hover:text-slate-800 transition-colors"><X className="w-6 h-6"/></button>
        <h2 className="text-3xl font-black text-slate-800 mb-10 tracking-tighter">
          {initialData ? t('edit') : t('addProject')}
        </h2>
        
        <div className="space-y-8">
          <div>
            <label className="block text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mb-4">{t('projectName')}</label>
            <input 
              autoFocus
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 text-xl font-black text-slate-800 focus:ring-8 focus:ring-emerald-500/10 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-200"
              placeholder="Напр. Гардероб"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mb-4">{t('thickness')}</label>
            <div className="grid grid-cols-3 gap-3">
              {[16, 18, 25].map(v => (
                <button
                  key={v}
                  onClick={() => setThickness(v)}
                  className={`py-5 rounded-2xl border-2 font-black transition-all ${
                    thickness === v 
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-600 shadow-xl shadow-emerald-500/10' 
                      : 'border-slate-50 bg-slate-50 text-slate-300 hover:border-slate-200'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-4 mt-12">
          <button 
            onClick={onClose}
            className="flex-1 py-5 text-slate-300 font-black uppercase tracking-widest text-xs"
          >
            {t('cancel')}
          </button>
          <button 
            onClick={() => name && onSubmit(name, thickness)}
            disabled={!name}
            className="flex-[2] py-5 bg-slate-900 text-white font-black rounded-2xl shadow-2xl shadow-slate-900/20 hover:bg-black disabled:opacity-30 disabled:shadow-none transition-all active:scale-95 uppercase tracking-widest text-xs"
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
    // For POLYCHKA, we don't need height validation as we hide it
    const isPolychka = type === ComponentType.POLYCHKA;
    const isDetail = type === ComponentType.DETAIL;
    
    if (!name || !w || (!isPolychka && !h)) return;
    if (!isDetail && !isPolychka && !d) return;
    if (isPolychka && !d) return; // Polychka needs depth

    onSubmit(type, name, {
      width: w,
      height: isPolychka ? 0 : h,
      depth: d || 0,
      quantity: qty,
      jointType: joint,
      slideThickness: slide,
      backOffset: offset
    });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-xl z-50 flex items-center justify-center p-4 no-print">
      <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[3rem] p-10 shadow-2xl scrollbar-hide relative">
        <button onClick={onClose} className="absolute top-8 right-8 text-slate-300 hover:text-slate-800 transition-colors"><X className="w-6 h-6"/></button>
        <h2 className="text-3xl font-black text-slate-800 mb-10 tracking-tighter">
          {initialData ? t('edit') : t('addComponent')}
        </h2>
        
        <div className="space-y-8">
          <div className="flex flex-wrap gap-2">
            {[ComponentType.TUMBA, ComponentType.POLYCHKA, ComponentType.SHUKHLIADA, ComponentType.DETAIL].map(ct => (
              <button
                key={ct}
                onClick={() => setType(ct)}
                className={`px-5 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                  type === ct 
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-600' 
                    : 'border-slate-50 bg-slate-50 text-slate-300 hover:border-slate-200'
                }`}
              >
                {t(ct as any)}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mb-3">Назва елементу</label>
            <input 
              autoFocus
              className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 font-black text-slate-800 outline-none focus:border-emerald-500 transition-all placeholder:text-slate-200"
              placeholder="Напр. Поличка взуттєва"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <InputField label={t('width')} value={w} onChange={setW} />
            <InputField label={t('height')} value={h} onChange={setH} disabled={type === ComponentType.POLYCHKA} />
            <InputField label={t('depth')} value={d} onChange={setD} disabled={type === ComponentType.DETAIL} />
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mb-3">{t('quantity')}</label>
            <input type="number" className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-6 py-4 font-black text-slate-800 outline-none" value={qty || ''} onChange={e => setQty(Number(e.target.value))} />
          </div>

          {type === ComponentType.TUMBA && (
            <div>
              <label className="block text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] mb-4">{t('joint')}</label>
              <div className="space-y-3">
                {[JointType.SIDES_BETWEEN, JointType.TOP_BOTTOM_BETWEEN, JointType.MIXED, JointType.KITCHEN_SLATS].map(jt => (
                  <button
                    key={jt}
                    onClick={() => setJoint(jt)}
                    className={`w-full text-left px-6 py-4 rounded-2xl border-2 text-xs font-black uppercase tracking-widest transition-all ${
                      joint === jt 
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-600' 
                        : 'border-slate-50 bg-slate-50 text-slate-400'
                    }`}
                  >
                    {t(jt as any)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {type === ComponentType.SHUKHLIADA && (
            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-6 rounded-[2rem]">
              <div>
                <label className="block text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3">{t('slideThickness')}</label>
                <input type="number" className="w-full bg-white border-2 border-slate-100 rounded-xl px-5 py-3 font-black text-slate-800 outline-none" value={slide} onChange={e => setSlide(Number(e.target.value))} />
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3">{t('backOffset')}</label>
                <input type="number" className="w-full bg-white border-2 border-slate-100 rounded-xl px-5 py-3 font-black text-slate-800 outline-none" value={offset} onChange={e => setOffset(Number(e.target.value))} />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-4 mt-12">
          <button 
            onClick={onClose}
            className="flex-1 py-5 text-slate-300 font-black uppercase tracking-widest text-xs"
          >
            {t('cancel')}
          </button>
          <button 
            onClick={handleSubmit}
            className="flex-[2] py-5 bg-emerald-600 text-white font-black rounded-2xl shadow-2xl shadow-emerald-500/20 hover:bg-emerald-700 transition-all active:scale-95 uppercase tracking-widest text-xs"
          >
            {t('calculate')}
          </button>
        </div>
      </div>
    </div>
  );
};

const InputField = ({ label, value, onChange, disabled }: any) => (
  <div className={disabled ? 'opacity-20' : 'opacity-100'}>
    <label className="block text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3">{label}</label>
    <input 
      type="number" 
      disabled={disabled}
      className={`w-full bg-slate-50 border-2 border-slate-100 rounded-2xl px-4 py-4 font-black text-slate-800 outline-none transition-opacity`} 
      value={value || ''} 
      onChange={e => onChange(Number(e.target.value))} 
    />
  </div>
);

export default App;
