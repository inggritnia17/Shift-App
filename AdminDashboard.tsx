import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../lib/queryClient';
import { supabase } from '../lib/supabase';
import { useToast } from '../hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { 
  Shield, 
  Users, 
  Calendar, 
  CheckCircle, 
  Clock, 
  BarChart3, 
  Moon, 
  Sun, 
  Bell, 
  LogOut,
  Plus,
  Filter,
  Search,
  Edit,
  Trash2,
  Eye
} from 'lucide-react';
import LoadingSpinner from './ui/LoadingSpinner';
import { useRealtime } from '../hooks/useRealtime';
import UserForm from './forms/UserForm';
import ShiftForm from './forms/ShiftForm';
import ShiftRequestForm from './forms/ShiftRequestForm';

interface Stats {
  totalGuards: number;
  activeShifts: number;
  pendingRequests: number;
  monthlyShifts: number;
}

interface Activity {
  id: string;
  action: string;
  details: string;
  created_at: string;
}

export default function AdminDashboard() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('dashboard');

  // Real-time subscriptions
  useRealtime('shifts', (payload) => {
    if (payload.type === 'shift_created' || payload.type === 'shift_updated') {
      queryClient.invalidateQueries({ queryKey: ['/api/shifts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      
      toast({
        title: "Real-time Update",
        description: payload.type === 'shift_created' ? "Shift baru telah dibuat" : "Shift telah diperbarui",
      });
    }
  });

  // Fetch statistics
  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ['/api/stats'],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Fetch activities
  const { data: activities, isLoading: activitiesLoading } = useQuery<Activity[]>({
    queryKey: ['/api/activities'],
    refetchInterval: 15000, // Refresh every 15 seconds
  });

  // Fetch shifts
  const { data: shifts, isLoading: shiftsLoading } = useQuery({
    queryKey: ['/api/shifts'],
  });

  // Fetch users
  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ['/api/users'],
  });

  // Fetch shift requests
  const { data: shiftRequests, isLoading: requestsLoading } = useQuery({
    queryKey: ['/api/shift-requests'],
  });

  // Delete mutations
  const deleteUserMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Berhasil!",
        description: "User berhasil dihapus",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Gagal menghapus user",
        variant: "destructive",
      });
    },
  });

  const deleteShiftMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/shifts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shifts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Berhasil!",
        description: "Shift berhasil dihapus",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Gagal menghapus shift",
        variant: "destructive",
      });
    },
  });

  const handleLogout = async () => {
    try {
      await signOut();
      toast({
        title: "Logout Berhasil",
        description: "Anda telah keluar dari sistem",
      });
    } catch (error) {
      toast({
        title: "Logout Gagal",
        description: "Terjadi kesalahan saat logout",
        variant: "destructive",
      });
    }
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Baru saja';
    if (diffInMinutes < 60) return `${diffInMinutes} menit yang lalu`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} jam yang lalu`;
    return `${Math.floor(diffInMinutes / 1440)} hari yang lalu`;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-custom-dark">
      {/* Top Navigation */}
      <nav className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700 sticky top-0 z-40 backdrop-blur-xl bg-white/80 dark:bg-gray-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Left: Brand & Title */}
            <div className="flex items-center space-x-4">
              <div className="w-8 h-8 bg-gradient-to-r from-custom-primary to-custom-secondary rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">Admin Dashboard</h1>
                <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">Real-time Shift Management</p>
              </div>
            </div>

            {/* Right: User Menu & Actions */}
            <div className="flex items-center space-x-4">
              {/* Real-time Status */}
              <div className="hidden sm:flex items-center space-x-2 text-xs text-custom-success">
                <div className="w-2 h-2 bg-custom-success rounded-full animate-pulse"></div>
                <span>Connected</span>
              </div>

              {/* Dark Mode Toggle */}
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleTheme}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </Button>

              {/* Notifications */}
              <Button variant="ghost" size="sm" className="relative p-2">
                <Bell className="w-5 h-5" />
                <Badge className="absolute -top-1 -right-1 w-5 h-5 bg-custom-error text-white text-xs rounded-full flex items-center justify-center p-0">
                  {stats?.pendingRequests || 0}
                </Badge>
              </Button>

              {/* User Profile */}
              <div className="flex items-center space-x-3">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{user?.name}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{user?.role}</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-custom-primary text-white flex items-center justify-center">
                  {user?.name?.charAt(0) || 'A'}
                </div>
              </div>

              {/* Logout */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="p-2 text-gray-400 hover:text-custom-error"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-20 md:pb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          {/* Tab Navigation */}
          <TabsList className="grid w-full grid-cols-5 mb-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            <TabsTrigger value="dashboard" className="flex items-center space-x-2">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="shifts" className="flex items-center space-x-2">
              <Calendar className="w-4 h-4" />
              <span className="hidden sm:inline">Kelola Shift</span>
            </TabsTrigger>
            <TabsTrigger value="users" className="flex items-center space-x-2">
              <Users className="w-4 h-4" />
              <span className="hidden sm:inline">Kelola User</span>
            </TabsTrigger>
            <TabsTrigger value="requests" className="flex items-center space-x-2 relative">
              <Clock className="w-4 h-4" />
              <span className="hidden sm:inline">Permintaan</span>
              {stats?.pendingRequests && stats.pendingRequests > 0 && (
                <Badge className="absolute -top-2 -right-2 w-5 h-5 bg-custom-error text-white text-xs rounded-full p-0">
                  {stats.pendingRequests}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="reports" className="flex items-center space-x-2">
              <BarChart3 className="w-4 h-4" />
              <span className="hidden sm:inline">Laporan</span>
            </TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-8">
            {/* Key Metrics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Total Satpam</p>
                      {statsLoading ? (
                        <div className="skeleton h-8 w-16 rounded"></div>
                      ) : (
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats?.totalGuards || 0}</p>
                      )}
                      <p className="text-xs text-custom-success mt-1">+2 bulan ini</p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center">
                      <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Shift Aktif</p>
                      {statsLoading ? (
                        <div className="skeleton h-8 w-16 rounded"></div>
                      ) : (
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats?.activeShifts || 0}</p>
                      )}
                      <p className="text-xs text-gray-500 mt-1">Dari {stats?.totalGuards || 0} total shift</p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-xl flex items-center justify-center">
                      <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Permintaan Pending</p>
                      {statsLoading ? (
                        <div className="skeleton h-8 w-16 rounded"></div>
                      ) : (
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats?.pendingRequests || 0}</p>
                      )}
                      <p className="text-xs text-custom-warning mt-1">Perlu persetujuan</p>
                    </div>
                    <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-xl flex items-center justify-center">
                      <Clock className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">Shift Bulan Ini</p>
                      {statsLoading ? (
                        <div className="skeleton h-8 w-16 rounded"></div>
                      ) : (
                        <p className="text-3xl font-bold text-gray-900 dark:text-white">{stats?.monthlyShifts || 0}</p>
                      )}
                      <p className="text-xs text-custom-success mt-1">+12% dari bulan lalu</p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-xl flex items-center justify-center">
                      <Calendar className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity & Quick Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Recent Activity */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Aktivitas Terkini</CardTitle>
                  <div className="real-time-indicator">
                    <span className="text-xs text-custom-success">Live</span>
                  </div>
                </CardHeader>
                <CardContent>
                  {activitiesLoading ? (
                    <div className="space-y-4">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="flex items-start space-x-3">
                          <div className="skeleton w-2 h-2 rounded-full mt-2"></div>
                          <div className="flex-1">
                            <div className="skeleton h-4 w-full mb-1"></div>
                            <div className="skeleton h-3 w-24"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {activities?.slice(0, 5).map((activity) => (
                        <div key={activity.id} className="flex items-start space-x-3">
                          <div className="w-2 h-2 bg-custom-success rounded-full mt-2 flex-shrink-0"></div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-900 dark:text-white">
                              {activity.details}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {formatRelativeTime(activity.created_at)}
                            </p>
                          </div>
                        </div>
                      )) || (
                        <p className="text-sm text-gray-500 text-center py-4">Belum ada aktivitas</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card>
                <CardHeader>
                  <CardTitle>Aksi Cepat</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4">
                    <Button
                      variant="outline"
                      className="p-4 h-auto flex flex-col items-start space-y-2 hover:bg-custom-primary/5"
                      onClick={() => setActiveTab('shifts')}
                    >
                      <div className="w-10 h-10 bg-custom-primary rounded-lg flex items-center justify-center">
                        <Plus className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-left">
                        <h4 className="font-medium text-gray-900 dark:text-white">Buat Shift</h4>
                        <p className="text-xs text-gray-500">Jadwalkan shift baru</p>
                      </div>
                    </Button>

                    <Button
                      variant="outline"
                      className="p-4 h-auto flex flex-col items-start space-y-2 hover:bg-custom-success/5"
                      onClick={() => setActiveTab('users')}
                    >
                      <div className="w-10 h-10 bg-custom-success rounded-lg flex items-center justify-center">
                        <Users className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-left">
                        <h4 className="font-medium text-gray-900 dark:text-white">Tambah Satpam</h4>
                        <p className="text-xs text-gray-500">Daftarkan satpam baru</p>
                      </div>
                    </Button>

                    <Button
                      variant="outline"
                      className="p-4 h-auto flex flex-col items-start space-y-2 hover:bg-custom-warning/5"
                      onClick={() => setActiveTab('requests')}
                    >
                      <div className="w-10 h-10 bg-custom-warning rounded-lg flex items-center justify-center">
                        <Clock className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-left">
                        <h4 className="font-medium text-gray-900 dark:text-white">Review Permintaan</h4>
                        <p className="text-xs text-gray-500">{stats?.pendingRequests || 0} permintaan pending</p>
                      </div>
                    </Button>

                    <Button
                      variant="outline"
                      className="p-4 h-auto flex flex-col items-start space-y-2 hover:bg-blue-500/5"
                      onClick={() => setActiveTab('reports')}
                    >
                      <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                        <BarChart3 className="w-5 h-5 text-white" />
                      </div>
                      <div className="text-left">
                        <h4 className="font-medium text-gray-900 dark:text-white">Generate Laporan</h4>
                        <p className="text-xs text-gray-500">Buat laporan bulanan</p>
                      </div>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Shifts Management Tab */}
          <TabsContent value="shifts" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Kelola Shift</CardTitle>
                <ShiftForm />
              </CardHeader>
              <CardContent>
                {shiftsLoading ? (
                  <div className="flex justify-center py-8">
                    <LoadingSpinner />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Guard</TableHead>
                        <TableHead>Lokasi</TableHead>
                        <TableHead>Tanggal</TableHead>
                        <TableHead>Waktu</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(shifts as any[])?.map((shift: any) => (
                        <TableRow key={shift.id}>
                          <TableCell className="font-medium">
                            {shift.guard_name || 'Unknown Guard'}
                          </TableCell>
                          <TableCell>{shift.location}</TableCell>
                          <TableCell>{new Date(shift.date).toLocaleDateString('id-ID')}</TableCell>
                          <TableCell>{shift.start_time} - {shift.end_time}</TableCell>
                          <TableCell>
                            <Badge variant={
                              shift.status === 'completed' ? 'default' :
                              shift.status === 'active' ? 'destructive' : 'secondary'
                            }>
                              {shift.status === 'completed' ? 'Selesai' :
                               shift.status === 'active' ? 'Aktif' : 'Dijadwalkan'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end space-x-2">
                              <ShiftForm
                                shift={shift}
                                trigger={
                                  <Button variant="outline" size="sm">
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                }
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => deleteShiftMutation.mutate(shift.id)}
                                disabled={deleteShiftMutation.isPending}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )) || (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                            Belum ada shift. Klik "Tambah Shift" untuk memulai.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Users Management Tab */}
          <TabsContent value="users" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Kelola User</CardTitle>
                <UserForm />
              </CardHeader>
              <CardContent>
                {usersLoading ? (
                  <div className="flex justify-center py-8">
                    <LoadingSpinner />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nama</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(users as any[])?.map((user: any) => (
                        <TableRow key={user.id}>
                          <TableCell className="font-medium">{user.name}</TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>
                            <Badge variant={user.role === 'admin' ? 'destructive' : 'default'}>
                              {user.role === 'admin' ? 'Admin' : 'Guard'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={user.is_active ? 'default' : 'secondary'}>
                              {user.is_active ? 'Aktif' : 'Nonaktif'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end space-x-2">
                              <UserForm
                                user={user}
                                trigger={
                                  <Button variant="outline" size="sm">
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                }
                              />
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => deleteUserMutation.mutate(user.id)}
                                disabled={deleteUserMutation.isPending}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )) || (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                            Belum ada user. Klik "Tambah User" untuk memulai.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Shift Requests Management Tab */}
          <TabsContent value="requests" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Permintaan Ganti Shift</CardTitle>
                <ShiftRequestForm />
              </CardHeader>
              <CardContent>
                {requestsLoading ? (
                  <div className="flex justify-center py-8">
                    <LoadingSpinner />
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Requester</TableHead>
                        <TableHead>Tipe</TableHead>
                        <TableHead>Tanggal Diminta</TableHead>
                        <TableHead>Waktu</TableHead>
                        <TableHead>Alasan</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(shiftRequests as any[])?.map((request: any) => (
                        <TableRow key={request.id}>
                          <TableCell className="font-medium">
                            {request.requester_name || 'Unknown User'}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">
                              {request.request_type === 'swap' ? 'Tukar Shift' :
                               request.request_type === 'cover' ? 'Cari Pengganti' : 'Ubah Waktu'}
                            </Badge>
                          </TableCell>
                          <TableCell>{new Date(request.requested_date).toLocaleDateString('id-ID')}</TableCell>
                          <TableCell>{request.requested_start_time} - {request.requested_end_time}</TableCell>
                          <TableCell className="max-w-xs truncate">{request.reason}</TableCell>
                          <TableCell>
                            <Badge variant={
                              request.status === 'approved' ? 'default' :
                              request.status === 'rejected' ? 'destructive' : 'secondary'
                            }>
                              {request.status === 'approved' ? 'Disetujui' :
                               request.status === 'rejected' ? 'Ditolak' : 'Pending'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <ShiftRequestForm request={request} />
                          </TableCell>
                        </TableRow>
                      )) || (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-gray-500">
                            Belum ada permintaan ganti shift.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Laporan & Analitik</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12 text-gray-500">
                  <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Fitur laporan akan segera hadir</p>
                  <p className="text-sm">Dashboard analitik dengan grafik performa shift</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
