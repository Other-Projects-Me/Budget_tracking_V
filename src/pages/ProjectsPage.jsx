import { useEffect, useMemo, useState } from 'react'
import { getProjects, createProject, updateProject, deleteProject } from '../services/apiService'

function ProjectsPage() {
  // State for list
  const [projects, setProjects] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // State for form
  const [name, setName] = useState('')
  const [totalBudget, setTotalBudget] = useState('')
  const [busy, setBusy] = useState(false)
  const [success, setSuccess] = useState('')

  // Edit modal state
  const [projectToEdit, setProjectToEdit] = useState(null)
  const [editName, setEditName] = useState('')
  const [editBudget, setEditBudget] = useState('')
  const [editBusy, setEditBusy] = useState(false)
  const [editError, setEditError] = useState('')
  const isEditValid = useMemo(() => {
    const amt = Number(editBudget)
    return Boolean(editName && editName.trim()) && Number.isFinite(amt) && amt > 0
  }, [editName, editBudget])

  const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 })

  // Derived validity
  const isValid = useMemo(() => {
    const amt = Number(totalBudget)
    return Boolean(name && name.trim()) && Number.isFinite(amt) && amt > 0
  }, [name, totalBudget])

  useEffect(() => {
    let active = true
    const load = async () => {
      setIsLoading(true)
      setError('')
      try {
        const data = await getProjects()
        if (active) setProjects(Array.isArray(data) ? data : [])
      } catch (e) {
        if (active) setError(e?.message || 'Failed to load projects')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(''); setSuccess('')
    const amt = Number(totalBudget)
    if (!isValid) return
    setBusy(true)
    try {
      await createProject({ name: name.trim(), totalBudget: amt, status: 'Active' })
      setSuccess('Project created successfully!')
      setName(''); setTotalBudget('')
      // refresh list
      const data = await getProjects().catch(() => null)
      if (data) setProjects(Array.isArray(data) ? data : [])
    } catch (e) {
      setError(e?.message || 'Failed to create project')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="container">
      <div className="page-header">
        <h1 className="title">Projects</h1>
      </div>

      {/* Create Project Form */}
      <section className="card" aria-labelledby="create-project-title">
        <h3 id="create-project-title" className="section-title">Create Project</h3>
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-control">
            <label htmlFor="proj-name">Project Name</label>
            <input id="proj-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Alpha Initiative" />
          </div>
          <div className="form-control">
            <label htmlFor="proj-budget">Total Budget</label>
            <input id="proj-budget" type="number" value={totalBudget} onChange={(e) => setTotalBudget(e.target.value)} placeholder="0" />
          </div>
          {error && <p className="error-text" role="alert">{error}</p>}
          {success && <p className="success-text" role="status">{success}</p>}
          <div className="header-actions">
            <button className="btn btn-primary" type="submit" disabled={busy || !isValid}>Create Project</button>
          </div>
        </form>
      </section>

      {/* Projects List */}
      <section className="card" aria-labelledby="projects-list-title">
        <h3 id="projects-list-title" className="section-title">All Projects</h3>
        {isLoading && <p className="muted">Loading...</p>}
        {error && !isLoading && <p className="error-text" role="alert">{error}</p>}
        {!isLoading && !error && (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Total Budget</th>
                  <th scope="col">Remaining Budget</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map(p => (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{fmt.format(p.totalBudget ?? p.total_budget ?? 0)}</td>
                    <td>{fmt.format(p.remainingBudget ?? p.remaining_budget ?? 0)}</td>
                    <td>{p.status}</td>
                    <td className="text-right">
                      <div className="actions">
                        <button className="btn btn-secondary" type="button" onClick={() => {
                          setProjectToEdit(p)
                          setEditName(p.name)
                          setEditBudget(String(p.totalBudget ?? p.total_budget ?? ''))
                          setEditError('')
                        }}>Edit</button>
                        <button className="btn btn-danger" type="button" onClick={async () => {
                          if (!window.confirm('Are you sure you want to delete this project?')) return
                          try {
                            await deleteProject(p.id)
                            setProjects(prev => prev.filter(x => x.id !== p.id))
                            setSuccess('Project deleted successfully!')
                          } catch (e) {
                            if (String(e?.message || '').toLowerCase().includes('forbid')) {
                              setError('You are not authorized to delete this project.')
                            } else {
                              setError(e?.message || 'Failed to delete project')
                            }
                          }
                        }}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {projects.length === 0 && (
                  <tr>
                    <td colSpan={3} className="muted">No projects found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {/* Edit Modal */}
     {projectToEdit && (
       <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-project-title">
         <div className="modal">
           <h3 id="edit-project-title" className="section-title">Edit Project</h3>
           <form className="form" onSubmit={async (e) => {
             e.preventDefault()
             setEditError('')
             if (!isEditValid) return
             setEditBusy(true)
             try {
               const amt = Number(editBudget)
               await updateProject(projectToEdit.id, { name: editName.trim(), totalBudget: amt, status: projectToEdit.status || 'Active' })
               // refresh list
               const data = await getProjects().catch(() => null)
               if (data) setProjects(Array.isArray(data) ? data : [])
               setProjectToEdit(null)
             } catch (e) {
               setEditError(e?.message || 'Failed to update project')
             } finally {
               setEditBusy(false)
             }
           }}>
             <div className="form-control">
               <label htmlFor="edit-name">Project Name</label>
               <input id="edit-name" type="text" value={editName} onChange={(e) => setEditName(e.target.value)} />
             </div>
             <div className="form-control">
               <label htmlFor="edit-budget">Total Budget</label>
               <input id="edit-budget" type="number" value={editBudget} onChange={(e) => setEditBudget(e.target.value)} />
             </div>
             {editError && <p className="error-text" role="alert">{editError}</p>}
             <div className="header-actions">
               <button className="btn" type="button" onClick={() => setProjectToEdit(null)} disabled={editBusy}>Cancel</button>
               <button className="btn btn-primary" type="submit" disabled={editBusy || !isEditValid}>Save Changes</button>
             </div>
           </form>
         </div>
       </div>
     )}
   </main>
 )
}

export default ProjectsPage
