import { useState, useEffect } from "react";
import {
  TrendingUp,
  ShoppingBag,
  Users,
  Watch,
  BookOpen,
  Award,
  Layers,
  Tag,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import toast from "react-hot-toast";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

const PERIODS = [
  { key: "yearly", label: "Yearly" },
  { key: "monthly", label: "Monthly" },
  { key: "weekly", label: "Weekly" },
  { key: "daily", label: "Daily" },
];

const formatCurrency = (val) =>
  `₹${Number(val || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

const TopListCard = ({ title, icon: Icon, items = [], emptyText }) => (
  <div className="luxury-panel p-5 flex flex-col">
    <div className="flex items-center gap-2.5 pb-3.5 mb-3.5 border-b border-[#30463B]">
      <div className="p-2 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#FFE9B0]">
        <Icon className="w-4 h-4" />
      </div>
      <h3 className="text-sm font-heading tracking-[0.15em] text-[#FFE9B0] uppercase">
        {title}
      </h3>
    </div>

    {items.length === 0 ? (
      <p className="text-xs text-[#9CA3AF] py-6 text-center">{emptyText}</p>
    ) : (
      <div className="space-y-2.5">
        {items.map((item, idx) => (
          <div
            key={`${item.name}-${idx}`}
            className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[#0B1713]/70 border border-[#30463B]/60 hover:border-[#D4AF37]/40 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-5 h-5 rounded-full bg-[#172A21] border border-[#30463B] text-[10px] font-semibold text-[#FFE9B0] flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <span className="text-xs sm:text-sm text-[#F3F4F6] truncate font-medium">
                {item.name}
              </span>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs font-semibold text-[#FFE9B0]">
                {item.sold} sold
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
                {formatCurrency(item.revenue)}
              </p>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

const AdminDashboard = () => {
  const [period, setPeriod] = useState("yearly");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    stats: {
      totalRevenue: 0,
      totalOrders: 0,
      totalUsers: 0,
      totalProducts: 0,
    },
    chartData: [],
    topProducts: [],
    topCategories: [],
    topBrands: [],
    ledgerOrders: [],
  });

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/admin/dashboard?period=${period}`);
        if (res.data?.success) {
          setData({
            stats: res.data.stats || {},
            chartData: res.data.chartData || [],
            topProducts: res.data.topProducts || [],
            topCategories: res.data.topCategories || [],
            topBrands: res.data.topBrands || [],
            ledgerOrders: res.data.ledgerOrders || [],
          });
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, [period]);

  const handleDownloadLedger = () => {
    if (!data.ledgerOrders.length) {
      toast.error("No orders available for Ledger Book");
      return;
    }

    const doc = new jsPDF({ orientation: "landscape" });
    doc.setFontSize(16);
    doc.text("NUVORA — Official Ledger Book", 14, 16);
    doc.setFontSize(10);
    doc.text(
      `Period: ${period.toUpperCase()} | Generated: ${new Date().toLocaleString("en-IN")}`,
      14,
      23,
    );

    const rows = data.ledgerOrders.map((o, idx) => [
      idx + 1,
      o.orderNumber || o._id?.slice(-8)?.toUpperCase() || "-",
      new Date(o.createdAt).toLocaleDateString("en-IN"),
      o.user?.name || "Customer",
      o.paymentMethod || "-",
      o.paymentStatus || "-",
      o.orderStatus || "-",
      `Rs. ${Number((o.offerDiscount || 0) + (o.couponDiscount || 0)).toLocaleString("en-IN")}`,
      `Rs. ${Number(o.totalAmount || 0).toLocaleString("en-IN")}`,
    ]);

    autoTable(doc, {
      startY: 28,
      head: [
        [
          "#",
          "Order ID",
          "Date",
          "Customer",
          "Payment",
          "Pay Status",
          "Order Status",
          "Discounts",
          "Net Amount",
        ],
      ],
      body: rows,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [23, 42, 33], textColor: [255, 233, 176] },
    });

    doc.save(
      `nuvora-ledger-${period}-${new Date().toISOString().slice(0, 10)}.pdf`,
    );
    toast.success("Ledger Book PDF downloaded");
  };

  const statCards = [
    {
      label: "Total Revenue",
      value: formatCurrency(data.stats.totalRevenue),
      icon: TrendingUp,
    },
    {
      label: "Active Orders",
      value: data.stats.totalOrders ?? 0,
      icon: ShoppingBag,
    },
    {
      label: "Registered Users",
      value: data.stats.totalUsers ?? 0,
      icon: Users,
    },
    {
      label: "Listed Timepieces",
      value: data.stats.totalProducts ?? 0,
      icon: Watch,
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header & Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-heading tracking-[0.2em] text-[#FFE9B0] uppercase">
              Executive Dashboard
            </h1>
            <p className="text-xs text-[#9CA3AF] mt-1">
              Revenue analytics, top performers & ledger overview
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-lg bg-[#0B1713] border border-[#30463B] p-1">
              {PERIODS.map((p) => (
                <button
                  key={p.key}
                  onClick={() => setPeriod(p.key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    period === p.key
                      ? "bg-[#D4AF37] text-[#0B1713] font-semibold"
                      : "text-[#9CA3AF] hover:text-[#FFE9B0]"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              onClick={handleDownloadLedger}
              className="luxury-btn-outline flex items-center gap-2 text-xs px-3.5 py-2"
            >
              <BookOpen className="w-4 h-4" />
              Ledger Book (PDF)
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="luxury-panel p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs uppercase tracking-[0.14em] text-[#9CA3AF]">
                    {card.label}
                  </span>
                  <div className="p-2 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#FFE9B0]">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <p className="text-2xl font-heading font-semibold text-[#FFE9B0] mt-3">
                  {loading ? "..." : card.value}
                </p>
              </div>
            );
          })}
        </div>

        {/* Revenue Chart */}
        <div className="luxury-panel p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-heading tracking-[0.16em] text-[#FFE9B0] uppercase">
              Revenue Trend ({period})
            </h2>
            <span className="text-xs text-[#9CA3AF]">Non-cancelled orders</span>
          </div>

          <div className="h-72 w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center text-xs text-[#9CA3AF]">
                Loading chart...
              </div>
            ) : data.chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#9CA3AF]">
                No sales data found for this period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.chartData}>
                  <defs>
                    <linearGradient
                      id="goldRevenue"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#D4AF37"
                        stopOpacity={0.45}
                      />
                      <stop
                        offset="95%"
                        stopColor="#D4AF37"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#30463B"
                    opacity={0.4}
                  />
                  <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} />
                  <YAxis
                    stroke="#9CA3AF"
                    fontSize={11}
                    tickFormatter={(v) =>
                      `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#121C18",
                      borderColor: "#30463B",
                      borderRadius: "8px",
                      color: "#FFE9B0",
                      fontSize: "12px",
                    }}
                    formatter={(value, name) => [
                      name === "revenue" ? formatCurrency(value) : value,
                      name === "revenue" ? "Revenue" : "Orders",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#D4AF37"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#goldRevenue)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Top 10 Lists */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <TopListCard
            title="Top 10 Products"
            icon={Award}
            items={data.topProducts}
            emptyText="No product sales yet."
          />
          <TopListCard
            title="Top 10 Categories"
            icon={Layers}
            items={data.topCategories}
            emptyText="No category sales yet."
          />
          <TopListCard
            title="Top 10 Brands"
            icon={Tag}
            items={data.topBrands}
            emptyText="No brand sales yet."
          />
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
