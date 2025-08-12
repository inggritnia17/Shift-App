import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Shield, Calendar, Clock, Info, Moon, Sun, LogOut, Plus } from 'lucide-react';
import { useRealtime } from '../hooks/useRealtime';
import LoadingSpinner from './ui/LoadingSpinner';
import ShiftRequestForm from './forms/ShiftRequestForm';

export default function GuardDashboard() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('myShifts');

  // Real-time subscriptions for guard-specific updates
  useRealtime('shifts', (payload) => {
    if (payload.type === 'shift_created' || payload.type === 'shift_updated') {
      queryClient.invalidateQueries({ queryKey: ['/api/shifts'] });
      
      toast({
        title: "Real-time Update",
        description: payload.type === 'shift_created' ? "Shift baru telah dibuat" : "Shift telah diperbarui",
      });
    }
  });

  useRealtime('shift-requests', (payload) => {
    if (payload.type === 'shift_request_accepted' || payload.type === 'shift_request_rejected') {
      queryClient.invalidateQueries({ queryKey: ['/api/shift-requests'] });
      
      toast({
        title: "Permintaan Diperbarui",
        description: payload.type === 'shift_request_accepted' ? "Permintaan Anda telah diterima" : "Permintaan Anda telah ditolak",
        variant: payload.type === 'shift_request_accepted' ? 'default' : 'destructive',
      });
    }
  });

  // Fetch guard's shifts
  const { data: myShifts, isLoading: shiftsLoading } = useQuery({
    queryKey: ['/api/shifts'],
    select: (data: any[]) => data?.filter(shift => shift.guard_id === user?.id) || [],
    enabled: !!user?.id,
  });

  // Fetch guard's shift requests
  const { data: myRequests, isLoading: requestsLoading } = useQuery({
    queryKey: ['/api/shift-requests'],
    select: (data: any[]) => data?.filter(request => request.requester_id === user?.id) || [],
    enabled: !!user?.id,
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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-custom-dark">
      {/* Navigation */}
      <nav className="bg-white dark:bg-gray-800 shadow-lg border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="w-8 h-8 bg-custom-primary rounded-lg flex items-center justify-center mr-3">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900 dark:text-white">Dashboard Satpam</span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600 dark:text-gray-400">Selamat datang, {user?.name}</span>
              
              {/* Dark Mode Toggle */}
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleTheme}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </Button>
              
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Guard Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            <TabsTrigger value="myShifts" className="flex items-center space-x-2 data-[state=active]:bg-custom-primary data-[state=active]:text-white">
              <Calendar className="w-4 h-4" />
              <span>Shift Saya</span>
            </TabsTrigger>
            <TabsTrigger value="requests" className="flex items-center space-x-2 data-[state=active]:bg-custom-primary data-[state=active]:text-white">
              <Clock className="w-4 h-4" />
              <span>Permintaan</span>
            </TabsTrigger>
            <TabsTrigger value="info" className="flex items-center space-x-2 data-[state=active]:bg-custom-primary data-[state=active]:text-white">
              <Info className="w-4 h-4" />
              <span>Informasi</span>
            </TabsTrigger>
          </TabsList>

          {/* My Shifts Tab */}
          <TabsContent value="myShifts" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Jadwal Shift Saya</CardTitle>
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
                        <TableHead>Lokasi</TableHead>
                        <TableHead>Tanggal</TableHead>
                        <TableHead>Waktu</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Aksi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {myShifts?.map((shift: any) => (
                        <TableRow key={shift.id}>
                          <TableCell className="font-medium">{shift.location}</TableCell>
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
                            {shift.status === 'scheduled' && (
                              <ShiftRequestForm
                                trigger={
                                  <Button size="sm">
                                    <Plus className="h-4 w-4 mr-1" />
                                    Buat Permintaan
                                  </Button>
                                }
                              />
                            )}
                          </TableCell>
                        </TableRow>
                      )) || (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-gray-500">
                            Belum ada shift yang ditugaskan untuk Anda.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Requests Tab */}
          <TabsContent value="requests" className="space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Permintaan Ganti Shift Saya</CardTitle>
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
                        <TableHead>Tipe Permintaan</TableHead>
                        <TableHead>Tanggal Diminta</TableHead>
                        <TableHead>Waktu</TableHead>
                        <TableHead>Alasan</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Tanggal Dibuat</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {myRequests?.map((request: any) => (
                        <TableRow key={request.id}>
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
                          <TableCell className="text-sm text-gray-500">
                            {new Date(request.created_at).toLocaleDateString('id-ID')}
                          </TableCell>
                        </TableRow>
                      )) || (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                            Belum ada permintaan ganti shift yang dibuat.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Info Tab */}
          <TabsContent value="info">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Informasi Umum</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white mb-2">Jam Kerja:</p>
                      <p>• Shift Pagi: 07:00 - 15:00</p>
                      <p>• Shift Siang: 15:00 - 23:00</p>
                      <p>• Shift Malam: 23:00 - 07:00</p>
                    </div>
                    <div className="mt-4">
                      <p className="font-semibold text-gray-900 dark:text-white mb-2">Kontak Emergency:</p>
                      <p>• Security Office: 021-1234567</p>
                      <p>• Manager: 021-7654321</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Pengumuman</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="border-l-4 border-custom-primary pl-4">
                      <p className="font-medium text-gray-900 dark:text-white text-sm">Sistem PWA Aktif</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Aplikasi sekarang mendukung mode offline dan notifikasi real-time
                      </p>
                    </div>
                    <div className="border-l-4 border-custom-success pl-4">
                      <p className="font-medium text-gray-900 dark:text-white text-sm">Update Fitur</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Fitur ganti shift dan laporan kehadiran sedang dalam pengembangan
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
