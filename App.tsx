
import React, { useState, useEffect, useMemo } from 'react';
import { Project, ComponentType, JointType, Language, FurnitureComponent, FillingType, FillingElement, CutDetail } from './types';
import { translations, useI18n } from './i18n';
import { calculateComponentDetails, calculateProjectTotalArea } from './calculator';
import {
  Plus, Trash2, ChevronRight, ArrowLeft, Save,
  Printer, MoreVertical, Layers, Package, Ruler, Globe, Edit, X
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

  // Navigation state
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeComponentId, setActiveComponentId] = useState<string | null>(null);
  
  // Modals / Forms
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isComponentModalOpen, setIsComponentModalOpen] = useState(false);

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

  // Handlers
  const addProject = (name: string, thickness: number) => {
    const newProject: Project = {
      id: crypto.randomUUID(),
      name,
      thickness,
      components: []
    };
    setProjects([...projects, newProject]);
    setIsProjectModalOpen(false);
  };

  const deleteProject = (id: string) => {
    if (window.confirm(t('confirmDelete'))) {
      setProjects(projects.filter(p => p.id !== id));
      if (activeProjectId === id) setActiveProjectId(null);
    }
  };

  const addComponent = (type: ComponentType, name: string, params: FurnitureComponent['params']) => {
    if (!activeProject) return;
    
    const newComp = calculateComponentDetails(type, name, params, activeProject.thickness);
    const updatedProjects = projects.map(p => {
      if (p.id === activeProject.id) {
        return { ...p, components: [...p.components, newComp] };
      }
      return p;
    });
    setProjects(updatedProjects);
    setIsComponentModalOpen(false);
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

  const updateComponentDetail = (detailIndex: number, detailData: any) => {
    if (!activeProject || !activeComponent) return;
    const updatedProjects = projects.map(p => {
      if (p.id === activeProject.id) {
        return {
          ...p,
          components: p.components.map(c => {
            if (c.id === activeComponent.id) {
              const updatedDetails = [...c.details];
              updatedDetails[detailIndex] = {
                ...detailData,
                area: (detailData.width * detailData.height * detailData.quantity) / 1000000
              };
              const totalArea = updatedDetails.reduce((sum, d) => sum + d.area, 0);
              return { ...c, details: updatedDetails, totalArea };
            }
            return c;
          })
        };
      }
      return p;
    });
    setProjects(updatedProjects);
  };

  const deleteComponentDetail = (detailIndex: number) => {
    if (!activeProject || !activeComponent || !window.confirm(t('confirmDelete'))) return;
    const updatedProjects = projects.map(p => {
      if (p.id === activeProject.id) {
        return {
          ...p,
          components: p.components.map(c => {
            if (c.id === activeComponent.id) {
              const updatedDetails = c.details.filter((_, idx) => idx !== detailIndex);
              const totalArea = updatedDetails.reduce((sum, d) => sum + d.area, 0);
              return { ...c, details: updatedDetails, totalArea };
            }
            return c;
          })
        };
      }
      return p;
    });
    setProjects(updatedProjects);
  };

  const addComponentDetail = (detailData: any) => {
    if (!activeProject || !activeComponent) return;
    const updatedProjects = projects.map(p => {
      if (p.id === activeProject.id) {
        return {
          ...p,
          components: p.components.map(c => {
            if (c.id === activeComponent.id) {
              const newDetail: CutDetail = {
                ...detailData,
                area: (detailData.width * detailData.height * detailData.quantity) / 1000000
              };
              const updatedDetails = [...c.details, newDetail];
              const totalArea = updatedDetails.reduce((sum, d) => sum + d.area, 0);
              return { ...c, details: updatedDetails, totalArea };
            }
            return c;
          })
        };
      }
      return p;
    });
    setProjects(updatedProjects);
  };

  const updateComponentFilling = (fillingId: string, fillingData: any) => {
    if (!activeProject || !activeComponent) return;
    const updatedProjects = projects.map(p => {
      if (p.id === activeProject.id) {
        return {
          ...p,
          components: p.components.map(c => {
            if (c.id === activeComponent.id) {
              const updatedFilling = (c.filling || []).map(f =>
                f.id === fillingId ? { ...f, ...fillingData } : f
              );
              return { ...c, filling: updatedFilling };
            }
            return c;
          })
        };
      }
      return p;
    });
    setProjects(updatedProjects);
  };

  const deleteComponentFilling = (fillingId: string) => {
    if (!activeProject || !activeComponent || !window.confirm(t('confirmDelete'))) return;
    const updatedProjects = projects.map(p => {
      if (p.id === activeProject.id) {
        return {
          ...p,
          components: p.components.map(c => {
            if (c.id === activeComponent.id) {
              const updatedFilling = (c.filling || []).filter(f => f.id !== fillingId);
              return { ...c, filling: updatedFilling };
            }
            return c;
          })
        };
      }
      return p;
    });
    setProjects(updatedProjects);
  };

  const addComponentFilling = (fillingData: any) => {
    if (!activeProject || !activeComponent) return;
    const updatedProjects = projects.map(p => {
      if (p.id === activeProject.id) {
        return {
          ...p,
          components: p.components.map(c => {
            if (c.id === activeComponent.id) {
              const newFilling: FillingElement = {
                id: crypto.randomUUID(),
                ...fillingData
              };
              const updatedFilling = [...(c.filling || []), newFilling];
              return { ...c, filling: updatedFilling };
            }
            return c;
          })
        };
      }
      return p;
    });
    setProjects(updatedProjects);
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
        onUpdateDetail={updateComponentDetail}
        onDeleteDetail={deleteComponentDetail}
        onAddDetail={addComponentDetail}
        onUpdateFilling={updateComponentFilling}
        onDeleteFilling={deleteComponentFilling}
        onAddFilling={addComponentFilling}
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
        t={t}
        isModalOpen={isComponentModalOpen}
        onCloseModal={() => setIsComponentModalOpen(false)}
        onSubmitComponent={addComponent}
      />
    );
  }

  return (
    <div className="max-w-xl mx-auto min-h-screen pb-24 relative px-4 pt-6">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">{t('projects')}</h1>
          <p className="text-emerald-600 font-medium">{t('totalArea')}: {globalTotalArea} m²</p>
        </div>
        <button 
          onClick={toggleLang}
          className="p-2 rounded-full bg-white shadow-sm border border-slate-200 hover:bg-slate-50 transition-colors"
        >
          <Globe className="w-5 h-5 text-slate-600" />
        </button>
      </header>

      <div className="space-y-4">
        {projects.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">{t('noProjects')}</p>
          </div>
        ) : (
          projects.map(p => (
            <div 
              key={p.id}
              className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 flex justify-between items-center group active:scale-95 transition-transform"
              onClick={() => setActiveProjectId(p.id)}
            >
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-slate-800">{p.name}</h3>
                <div className="flex gap-4 mt-1">
                  <span className="text-xs font-medium px-2 py-0.5 bg-slate-100 text-slate-600 rounded-md">
                    {p.thickness}mm DSP
                  </span>
                  <span className="text-xs font-medium px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-md">
                    {calculateProjectTotalArea(p).toFixed(2)} m²
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={(e) => { e.stopPropagation(); deleteProject(p.id); }}
                  className="p-2 text-slate-400 hover:text-red-500"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
                <ChevronRight className="text-slate-300" />
              </div>
            </div>
          ))
        )}
      </div>

      <button 
        onClick={() => setIsProjectModalOpen(true)}
        className="fixed bottom-8 right-8 w-14 h-14 bg-emerald-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-emerald-700 transition-colors z-10"
      >
        <Plus className="w-8 h-8" />
      </button>

      {isProjectModalOpen && (
        <ProjectFormModal 
          t={t} 
          onClose={() => setIsProjectModalOpen(false)} 
          onSubmit={addProject} 
        />
      )}
    </div>
  );
};

// --- View Components ---

const ProjectDashboard = ({ project, onBack, onAddComponent, onSelectComponent, onDeleteComponent, t, isModalOpen, onCloseModal, onSubmitComponent }: any) => {
  return (
    <div className="max-w-xl mx-auto min-h-screen pb-24 px-4 pt-6">
      <button onClick={onBack} className="mb-6 flex items-center gap-2 text-slate-600 font-medium">
        <ArrowLeft className="w-4 h-4" /> {t('back')}
      </button>

      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">{project.name}</h1>
        <div className="flex gap-2 mt-2">
          <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-sm font-semibold">
            {calculateProjectTotalArea(project).toFixed(2)} m²
          </span>
          <span className="bg-slate-100 text-slate-700 px-3 py-1 rounded-full text-sm font-semibold">
            {project.thickness}mm
          </span>
        </div>
      </header>

      <div className="space-y-4">
        {project.components.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed border-slate-200">
            <Layers className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">{t('noComponents')}</p>
          </div>
        ) : (
          project.components.map((c: FurnitureComponent) => (
            <div 
              key={c.id}
              onClick={() => onSelectComponent(c.id)}
              className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 flex justify-between items-center active:scale-95 transition-transform"
            >
              <div>
                <h3 className="text-lg font-semibold text-slate-800">{c.name}</h3>
                <p className="text-sm text-slate-500 uppercase tracking-wider font-bold">
                  {t(c.type as any)} • {c.params.width}x{c.params.height}x{c.params.depth}
                </p>
                <p className="text-emerald-600 text-sm font-medium mt-1">{c.totalArea.toFixed(2)} m²</p>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={(e) => { e.stopPropagation(); onDeleteComponent(c.id); }}
                  className="p-2 text-slate-300 hover:text-red-500"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
                <ChevronRight className="text-slate-300" />
              </div>
            </div>
          ))
        )}
      </div>

      <button 
        onClick={onAddComponent}
        className="fixed bottom-8 right-8 w-14 h-14 bg-emerald-600 text-white rounded-full shadow-lg flex items-center justify-center hover:bg-emerald-700 transition-colors"
      >
        <Plus className="w-8 h-8" />
      </button>

      {isModalOpen && (
        <ComponentFormModal t={t} onClose={onCloseModal} onSubmit={onSubmitComponent} />
      )}
    </div>
  );
};

const DetailView = ({ component, onBack, t, thickness, onUpdateDetail, onDeleteDetail, onAddDetail, onUpdateFilling, onDeleteFilling, onAddFilling }: any) => {
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isFillingModalOpen, setIsFillingModalOpen] = useState(false);
  const [editingDetail, setEditingDetail] = useState<{detail: CutDetail, index: number} | null>(null);
  const [editingFilling, setEditingFilling] = useState<FillingElement | null>(null);

  const handleEditDetail = (detail: CutDetail, index: number) => {
    setEditingDetail({detail, index});
    setIsDetailModalOpen(true);
  };

  const handleAddDetail = () => {
    setEditingDetail(null);
    setIsDetailModalOpen(true);
  };

  const handleDetailSubmit = (detailData: any) => {
    if (editingDetail !== null) {
      onUpdateDetail(editingDetail.index, detailData);
    } else {
      onAddDetail(detailData);
    }
    setIsDetailModalOpen(false);
    setEditingDetail(null);
  };

  const handleEditFilling = (element: FillingElement) => {
    setEditingFilling(element);
    setIsFillingModalOpen(true);
  };

  const handleAddFilling = () => {
    setEditingFilling(null);
    setIsFillingModalOpen(true);
  };

  const handleFillingSubmit = (fillingData: any) => {
    if (editingFilling) {
      onUpdateFilling(editingFilling.id, fillingData);
    } else {
      onAddFilling(fillingData);
    }
    setIsFillingModalOpen(false);
    setEditingFilling(null);
  };

  return (
    <div className="max-w-xl mx-auto min-h-screen pb-24 px-4 pt-6 bg-slate-50">
      <div className="flex justify-between items-center mb-6 no-print">
        <button onClick={onBack} className="flex items-center gap-2 text-slate-600 font-medium">
          <ArrowLeft className="w-4 h-4" /> {t('back')}
        </button>
        <button
          onClick={() => window.print()}
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-sm font-medium"
        >
          <Printer className="w-4 h-4" /> {t('print')}
        </button>
      </div>

      <header className="mb-8 p-6 bg-white rounded-2xl shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-slate-800">{component.name}</h1>
        <p className="text-slate-500 uppercase text-xs tracking-widest font-bold mt-1">{t(component.type)}</p>

        <div className="grid grid-cols-3 gap-4 mt-6">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
            <p className="text-[10px] text-slate-400 font-bold uppercase">{t('width')}</p>
            <p className="text-lg font-bold text-slate-700">{component.params.width}mm</p>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
            <p className="text-[10px] text-slate-400 font-bold uppercase">{t('height')}</p>
            <p className="text-lg font-bold text-slate-700">{component.params.height}mm</p>
          </div>
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
            <p className="text-[10px] text-slate-400 font-bold uppercase">{t('depth')}</p>
            <p className="text-lg font-bold text-slate-700">{component.params.depth}mm</p>
          </div>
        </div>
      </header>

      {/* Main Details Section */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-6">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex justify-between items-center">
          <h2 className="font-bold text-slate-800 text-lg">{t('mainDetails')}</h2>
          <div className="flex items-center gap-3">
            <span className="text-emerald-600 font-bold">{component.totalArea.toFixed(3)} m²</span>
            <button
              onClick={handleAddDetail}
              className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors no-print"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {component.details.length === 0 ? (
          <div className="text-center py-12 px-6">
            <Package className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">{t('noMainDetails')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/50">
                <tr>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">{t('detailName')}</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">{t('dimensions')}</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">{t('quantity')}</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">{t('area')}</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right no-print">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {component.details.map((d: CutDetail, idx: number) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 text-sm font-semibold text-slate-700">{d.name}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">
                      <span className="font-mono">{Math.round(d.width)} x {Math.round(d.height)}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700 font-bold text-center">{d.quantity}</td>
                    <td className="px-6 py-4 text-sm text-emerald-600 font-bold text-right">{d.area.toFixed(3)}</td>
                    <td className="px-6 py-4 text-right no-print">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEditDetail(d, idx)}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteDetail(idx)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cabinet Filling Section */}
      <section className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden mb-6">
        <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex justify-between items-center">
          <h2 className="font-bold text-slate-800 text-lg">{t('cabinetFilling')}</h2>
          <button
            onClick={handleAddFilling}
            className="p-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors no-print"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {(!component.filling || component.filling.length === 0) ? (
          <div className="text-center py-12 px-6">
            <Layers className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 text-sm">{t('noFilling')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/50">
                <tr>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Назва</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">Тип</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider">{t('dimensions')}</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">{t('position')}</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-center">{t('quantity')}</th>
                  <th className="px-6 py-3 text-xs font-bold text-slate-400 uppercase tracking-wider text-right no-print">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {component.filling.map((f: FillingElement) => (
                  <tr key={f.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-4 text-sm font-semibold text-slate-700">{f.name}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-md text-xs font-bold uppercase">
                        {t(f.type as any)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">
                      <span className="font-mono">{f.width}x{f.height}x{f.depth}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-700 text-center">{f.position}mm</td>
                    <td className="px-6 py-4 text-sm text-slate-700 font-bold text-center">{f.quantity}</td>
                    <td className="px-6 py-4 text-right no-print">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleEditFilling(f)}
                          className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteFilling(f.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="mt-8 p-4 bg-amber-50 rounded-xl border border-amber-100">
        <p className="text-xs text-amber-800 font-medium">
          <Ruler className="w-3 h-3 inline mr-1 mb-0.5" />
          Розраховано для ДСП товщиною {thickness} мм. Всі розміри вказані в міліметрах.
        </p>
      </div>

      {isDetailModalOpen && (
        <DetailFormModal
          t={t}
          onClose={() => {
            setIsDetailModalOpen(false);
            setEditingDetail(null);
          }}
          onSubmit={handleDetailSubmit}
          detail={editingDetail?.detail}
        />
      )}

      {isFillingModalOpen && (
        <FillingFormModal
          t={t}
          onClose={() => {
            setIsFillingModalOpen(false);
            setEditingFilling(null);
          }}
          onSubmit={handleFillingSubmit}
          element={editingFilling}
          component={component}
          thickness={thickness}
        />
      )}
    </div>
  );
};

// --- Modals ---

const ProjectFormModal = ({ t, onClose, onSubmit }: any) => {
  const [name, setName] = useState('');
  const [thickness, setThickness] = useState(16);

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl p-8 animate-in slide-in-from-bottom duration-300">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">{t('addProject')}</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-slate-500 uppercase mb-2">{t('projectName')}</label>
            <input 
              autoFocus
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all"
              placeholder="Наприклад: Кухня, Шафа"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>
          
          <div>
            <label className="block text-sm font-bold text-slate-500 uppercase mb-2">{t('thickness')}</label>
            <div className="grid grid-cols-3 gap-3">
              {[16, 18, 25].map(v => (
                <button
                  key={v}
                  onClick={() => setThickness(v)}
                  className={`py-3 rounded-xl border-2 font-bold transition-all ${
                    thickness === v 
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700' 
                      : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button 
            onClick={onClose}
            className="flex-1 py-4 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-colors"
          >
            {t('cancel')}
          </button>
          <button 
            onClick={() => name && onSubmit(name, thickness)}
            disabled={!name}
            className="flex-1 py-4 bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-200 hover:bg-emerald-700 disabled:opacity-50 disabled:shadow-none transition-all"
          >
            {t('save')}
          </button>
        </div>
      </div>
    </div>
  );
};

const ComponentFormModal = ({ t, onClose, onSubmit }: any) => {
  const [type, setType] = useState<ComponentType>(ComponentType.TUMBA);
  const [name, setName] = useState('');
  const [w, setW] = useState<number>(0);
  const [h, setH] = useState<number>(0);
  const [d, setD] = useState<number>(0);
  const [qty, setQty] = useState<number>(1);
  const [joint, setJoint] = useState<JointType>(JointType.SIDES_BETWEEN);
  const [slide, setSlide] = useState<number>(13);
  const [offset, setOffset] = useState<number>(10);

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
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-8">
        <h2 className="text-2xl font-bold text-slate-800 mb-6">{t('addComponent')}</h2>
        
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {[ComponentType.TUMBA, ComponentType.POLYCHKA, ComponentType.SHUKHLIADA, ComponentType.DETAIL].map(ct => (
              <button
                key={ct}
                onClick={() => setType(ct)}
                className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest border-2 transition-all ${
                  type === ct 
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700' 
                    : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-slate-200'
                }`}
              >
                {t(ct as any)}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Назва виробу</label>
            <input 
              autoFocus
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="Напр. Нижня тумба, Шухляда 1"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2">{t('width')}</label>
              <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none" value={w || ''} onChange={e => setW(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2">{t('height')}</label>
              <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none" value={h || ''} onChange={e => setH(Number(e.target.value))} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2">{t('depth')}</label>
              <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none" value={d || ''} onChange={e => setD(Number(e.target.value))} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-2">{t('quantity')}</label>
            <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none" value={qty || ''} onChange={e => setQty(Number(e.target.value))} />
          </div>

          {type === ComponentType.TUMBA && (
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-3">{t('joint')}</label>
              <div className="space-y-2">
                {[JointType.SIDES_BETWEEN, JointType.TOP_BOTTOM_BETWEEN, JointType.MIXED, JointType.KITCHEN_SLATS].map(jt => (
                  <button
                    key={jt}
                    onClick={() => setJoint(jt)}
                    className={`w-full text-left px-4 py-3 rounded-xl border-2 text-sm font-medium transition-all ${
                      joint === jt 
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-700' 
                        : 'border-slate-100 bg-slate-50 text-slate-600'
                    }`}
                  >
                    {t(jt as any)}
                  </button>
                ))}
              </div>
            </div>
          )}

          {type === ComponentType.SHUKHLIADA && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">{t('slideThickness')}</label>
                <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none" value={slide} onChange={e => setSlide(Number(e.target.value))} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">{t('backOffset')}</label>
                <input type="number" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none" value={offset} onChange={e => setOffset(Number(e.target.value))} />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3 mt-10">
          <button 
            onClick={onClose}
            className="flex-1 py-4 text-slate-500 font-bold"
          >
            {t('cancel')}
          </button>
          <button 
            onClick={handleSubmit}
            className="flex-1 py-4 bg-emerald-600 text-white font-bold rounded-2xl shadow-lg hover:bg-emerald-700 transition-all"
          >
            {t('calculate')}
          </button>
        </div>
      </div>
    </div>
  );
};

const DetailFormModal = ({ t, onClose, onSubmit, detail }: any) => {
  const [name, setName] = useState(detail?.name || '');
  const [width, setWidth] = useState<number>(detail?.width || 0);
  const [height, setHeight] = useState<number>(detail?.height || 0);
  const [quantity, setQuantity] = useState<number>(detail?.quantity || 1);

  const handleSubmit = () => {
    if (!name || !width || !height || !quantity) return;
    onSubmit({ name, width, height, quantity });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-3xl p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">
            {detail ? t('editDetail') : t('addDetail')}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded-full">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
              {t('detailName')}
            </label>
            <input
              autoFocus
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="Напр. Бокова стінка"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
                {t('width')}
              </label>
              <input
                type="number"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
                value={width || ''}
                onChange={e => setWidth(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
                {t('height')}
              </label>
              <input
                type="number"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
                value={height || ''}
                onChange={e => setHeight(Number(e.target.value))}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
              {t('quantity')}
            </label>
            <input
              type="number"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
              value={quantity || ''}
              onChange={e => setQuantity(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button
            onClick={onClose}
            className="flex-1 py-4 text-slate-600 font-bold hover:bg-slate-50 rounded-xl transition-colors"
          >
            {t('cancel')}
          </button>
          <button
            onClick={handleSubmit}
            disabled={!name || !width || !height || !quantity}
            className="flex-1 py-4 bg-emerald-600 text-white font-bold rounded-xl shadow-lg shadow-emerald-200 hover:bg-emerald-700 disabled:opacity-50 disabled:shadow-none transition-all"
          >
            {t('save')}
          </button>
        </div>
      </div>
    </div>
  );
};

const FillingFormModal = ({ t, onClose, onSubmit, element, component, thickness }: any) => {
  const [type, setType] = useState<FillingType>(element?.type || FillingType.SHELF);
  const [name, setName] = useState(element?.name || '');
  const [width, setWidth] = useState<number>(element?.width || 0);
  const [height, setHeight] = useState<number>(element?.height || 0);
  const [depth, setDepth] = useState<number>(element?.depth || component?.params.depth || 0);
  const [position, setPosition] = useState<number>(element?.position || 0);
  const [quantity, setQuantity] = useState<number>(element?.quantity || 1);

  const handleSubmit = () => {
    let finalWidth = width;
    let finalHeight = height;
    let finalDepth = depth;

    // Для поличок автоматично розраховуємо ширину
    if (type === FillingType.SHELF) {
      finalWidth = component.params.width - (2 * thickness);
      finalHeight = thickness; // висота полички = товщина матеріалу
    }

    if (!name || !finalDepth) return;
    if (type !== FillingType.SHELF && (!finalWidth || !finalHeight)) return;

    onSubmit({ type, name, width: finalWidth, height: finalHeight, depth: finalDepth, position, quantity });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-8">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-slate-800">
            {element ? t('editFilling') : t('addFilling')}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded-full">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="space-y-6">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-3">
              {t('fillingType')}
            </label>
            <div className="flex flex-wrap gap-2">
              {[FillingType.SHELF, FillingType.DRAWER, FillingType.PARTITION].map(ft => (
                <button
                  key={ft}
                  onClick={() => setType(ft)}
                  className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest border-2 transition-all ${
                    type === ft
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                      : 'border-slate-100 bg-slate-50 text-slate-400 hover:border-slate-200'
                  }`}
                >
                  {t(ft as any)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
              Назва елемента
            </label>
            <input
              autoFocus
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
              placeholder="Напр. Полиця 1, Шухляда верхня"
              value={name}
              onChange={e => setName(e.target.value)}
            />
          </div>

          {type === FillingType.SHELF ? (
            // Для поличок - тільки глибина (ширина та висота розраховуються автоматично)
            <>
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                <p className="text-xs text-blue-800 font-medium">
                  ℹ️ Ширина полички автоматично розрахується: {component.params.width} - 2×{thickness} = {component.params.width - (2 * thickness)} мм
                </p>
                <p className="text-xs text-blue-700 mt-1">
                  Висота = товщина матеріалу ({thickness} мм)
                </p>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
                  {t('depth')} (мм)
                </label>
                <input
                  type="number"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
                  value={depth || ''}
                  onChange={e => setDepth(Number(e.target.value))}
                  placeholder={`За замовчуванням: ${component.params.depth}`}
                />
              </div>
            </>
          ) : (
            // Для шухляд та перегородок - всі розміри вручну
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
                  {t('width')}
                </label>
                <input
                  type="number"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
                  value={width || ''}
                  onChange={e => setWidth(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
                  {t('height')}
                </label>
                <input
                  type="number"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
                  value={height || ''}
                  onChange={e => setHeight(Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
                  {t('depth')}
                </label>
                <input
                  type="number"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
                  value={depth || ''}
                  onChange={e => setDepth(Number(e.target.value))}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
                {t('position')}
              </label>
              <input
                type="number"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
                value={position || ''}
                onChange={e => setPosition(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2">
                {t('quantity')}
              </label>
              <input
                type="number"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500"
                value={quantity || ''}
                onChange={e => setQuantity(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-10">
          <button
            onClick={onClose}
            className="flex-1 py-4 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition-colors"
          >
            {t('cancel')}
          </button>
          <button
            onClick={handleSubmit}
            disabled={!name || !depth || (type !== FillingType.SHELF && (!width || !height))}
            className="flex-1 py-4 bg-emerald-600 text-white font-bold rounded-2xl shadow-lg hover:bg-emerald-700 disabled:opacity-50 transition-all"
          >
            {t('save')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;
