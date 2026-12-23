import '@fontsource-variable/archivo/wdth.css'
import './style.css'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import App from './App'

const router = createBrowserRouter([{ path: '*', element: <App /> }], { basename: import.meta.env.BASE_URL })
createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />)
