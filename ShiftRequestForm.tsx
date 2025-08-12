import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiRequest } from '../../lib/queryClient';
import { useToast } from '../../hooks/use-toast';
import { useAuth } from '../../contexts/AuthContext';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '../ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Button } from '../ui/button';
import { Calendar } from '../ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Calendar as CalendarIcon, Plus, CheckCircle, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../../lib/utils';

const shiftRequestFormSchema = z.object({
  shift_id: z.string().min(1, 'Shift diperlukan'),
  request_type: z.enum(['swap', 'cover', 'change_time'], { required_error: 'Tipe permintaan diperlukan' }),
  requested_date: z.date({ required_error: 'Tanggal yang diminta diperlukan' }),
  requested_start_time: z.string().min(1, 'Waktu mulai diperlukan'),
  requested_end_time: z.string().min(1, 'Waktu selesai diperlukan'),
  reason: z.string().min(1, 'Alasan diperlukan'),
});

type ShiftRequestFormData = z.infer<typeof shiftRequestFormSchema>;

interface Shift {
  id: string;
  location: string;
  date: string;
  start_time: string;
  end_time: string;
  guard_name?: string;
}

interface ShiftRequest {
  id: string;
  original_shift_id: string;
  request_type: 'swap' | 'cover' | 'change_time';
  requested_date: string;
  requested_start_time: string;
  requested_end_time: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
}

interface ShiftRequestFormProps {
  request?: ShiftRequest;
  trigger?: React.ReactNode;
}

export default function ShiftRequestForm({ request, trigger }: ShiftRequestFormProps) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  // Fetch shifts for dropdown
  const { data: shifts } = useQuery<Shift[]>({
    queryKey: ['/api/shifts'],
  });

  const form = useForm<ShiftRequestFormData>({
    resolver: zodResolver(shiftRequestFormSchema),
    defaultValues: {
      shift_id: request?.original_shift_id || '',
      request_type: request?.request_type || 'swap',
      requested_date: request ? new Date(request.requested_date) : new Date(),
      requested_start_time: request?.requested_start_time || '',
      requested_end_time: request?.requested_end_time || '',
      reason: request?.reason || '',
    },
  });

  const createRequestMutation = useMutation({
    mutationFn: (data: ShiftRequestFormData) => fetch('/api/shift-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...data,
        requester_id: user?.id,
        original_shift_id: data.shift_id,
        requested_date: format(data.requested_date, 'yyyy-MM-dd'),
        status: 'pending',
      }),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shift-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Berhasil!",
        description: "Permintaan ganti shift berhasil dibuat",
      });
      setOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Gagal membuat permintaan",
        variant: "destructive",
      });
    },
  });

  const acceptRequestMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/shift-requests/${id}/accept`, {
      method: 'PUT',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shift-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Berhasil!",
        description: "Permintaan telah diterima",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Gagal menerima permintaan",
        variant: "destructive",
      });
    },
  });

  const rejectRequestMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/shift-requests/${id}/reject`, {
      method: 'PUT',
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shift-requests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      toast({
        title: "Berhasil!",
        description: "Permintaan telah ditolak",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Gagal menolak permintaan",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ShiftRequestFormData) => {
    createRequestMutation.mutate(data);
  };

  // If this is an existing request (for admin actions)
  if (request && user?.role === 'admin') {
    return (
      <div className="flex space-x-2">
        <Button
          size="sm"
          onClick={() => acceptRequestMutation.mutate(request.id)}
          disabled={acceptRequestMutation.isPending || request.status !== 'pending'}
        >
          <CheckCircle className="h-4 w-4 mr-1" />
          Terima
        </Button>
        <Button
          size="sm"
          variant="destructive"
          onClick={() => rejectRequestMutation.mutate(request.id)}
          disabled={rejectRequestMutation.isPending || request.status !== 'pending'}
        >
          <XCircle className="h-4 w-4 mr-1" />
          Tolak
        </Button>
      </div>
    );
  }

  const defaultTrigger = (
    <Button>
      <Plus className="h-4 w-4 mr-2" />
      Buat Permintaan
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Buat Permintaan Ganti Shift</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="shift_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Shift</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih shift" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {shifts?.map((shift) => (
                        <SelectItem key={shift.id} value={shift.id}>
                          {shift.location} - {format(new Date(shift.date), 'dd/MM/yyyy')} ({shift.start_time}-{shift.end_time})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="request_type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipe Permintaan</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Pilih tipe permintaan" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="swap">Tukar Shift</SelectItem>
                      <SelectItem value="cover">Cari Pengganti</SelectItem>
                      <SelectItem value="change_time">Ubah Waktu</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="requested_date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Tanggal yang Diminta</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Pilih tanggal</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0, 0, 0, 0))
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="requested_start_time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Waktu Mulai</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="requested_end_time"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Waktu Selesai</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Alasan</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Jelaskan alasan permintaan ganti shift..."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={createRequestMutation.isPending}
              >
                {createRequestMutation.isPending ? 'Mengirim...' : 'Kirim Permintaan'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}