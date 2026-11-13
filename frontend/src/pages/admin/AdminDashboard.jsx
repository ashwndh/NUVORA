import AdminLayout from './AdminLayout';

const AdminDashboard = () => {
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