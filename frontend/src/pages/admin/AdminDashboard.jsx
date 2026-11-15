import { useEffect } from 'react';
import AdminLayout from './AdminLayout';

const AdminDashboard = () => {
  useEffect(()=>{
    window.history.pushState(null,'',window.location.href);

    const handlePopState=()=>{
      window.history.pushState(null,'',window.location.href)
    };

    window.addEventListener('popstate',handlePopState);

    return()=>window.removeEventListener('popstate',handlePopState);

  },[])


  return (
    <AdminLayout>
      <div className="h-[calc(100vh-10rem)] flex items-center justify-center">
        <h1 className="text-3xl sm:text-4xl font-heading font-medium tracking-[0.25em] text-[#FFE9B0] uppercase text-center">
          Coming Soon...
        </h1>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;