import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { useToast } from '../hooks/use-toast';
import { Shield, Eye, EyeOff, Wifi, Bell, Smartphone } from 'lucide-react';
import LoadingSpinner from './ui/LoadingSpinner';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { signIn } = useAuth();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      await signIn(email, password);
      toast({
        title: "Login Berhasil",
        description: "Selamat datang di Shift Guard Management",
      });
    } catch (error: any) {
      toast({
        title: "Login Gagal",
        description: error.message || "Email atau password salah",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoLogin = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-custom-primary/10 via-custom-secondary/5 to-custom-primary/5 dark:from-custom-primary/5 dark:via-custom-secondary/2 dark:to-custom-primary/5 p-4">
      <div className="w-full max-w-md">
        <Card className="bg-white dark:bg-gray-800 shadow-xl border border-gray-100 dark:border-gray-700 fade-in">
          <CardContent className="p-8">
            {/* App Logo & Branding */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-r from-custom-primary to-custom-secondary rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Shift Guard</h1>
              <p className="text-gray-600 dark:text-gray-400">Sistem Manajemen Shift Satpam</p>
              <div className="real-time-indicator inline-block mt-2">
                <span className="text-xs text-custom-success font-medium">• Real-time Connected</span>
              </div>
            </div>

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Email atau Username
                </Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 text-base border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-custom-primary focus:border-transparent dark:bg-gray-700 dark:text-white transition-all duration-200"
                  placeholder="admin@company.com"
                  required
                />
              </div>

              <div>
                <Label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 text-base border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-custom-primary focus:border-transparent dark:bg-gray-700 dark:text-white pr-12 transition-all duration-200"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center">
                  <input type="checkbox" className="rounded border-gray-300 text-custom-primary focus:ring-custom-primary" />
                  <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">Ingat saya</span>
                </label>
                <button type="button" className="text-sm text-custom-primary hover:text-custom-secondary font-medium">
                  Lupa password?
                </button>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-custom-primary to-custom-secondary hover:from-custom-secondary hover:to-custom-primary text-white py-3 px-4 rounded-xl font-medium transition-all duration-200 focus:ring-2 focus:ring-custom-primary focus:ring-offset-2 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner className="w-5 h-5 mr-2" />
                    Memproses...
                  </>
                ) : (
                  'Masuk'
                )}
              </Button>
            </form>

            {/* Demo Credentials */}
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-600">
              <p className="text-sm text-gray-600 dark:text-gray-400 text-center mb-3">Demo Login:</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleDemoLogin('admin@company.com', 'admin123')}
                  className="bg-gray-100 dark:bg-gray-700 p-3 rounded-lg text-left hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  <p className="font-medium text-gray-900 dark:text-white text-xs">Admin</p>
                  <p className="text-xs text-gray-500">admin@company.com</p>
                </button>
                <button
                  onClick={() => handleDemoLogin('guard1@company.com', 'guard123')}
                  className="bg-gray-100 dark:bg-gray-700 p-3 rounded-lg text-left hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  <p className="font-medium text-gray-900 dark:text-white text-xs">Satpam</p>
                  <p className="text-xs text-gray-500">guard1@company.com</p>
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* PWA Features Info */}
        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">Fitur PWA Tersedia:</p>
          <div className="flex justify-center space-x-4 text-xs text-gray-500">
            <span className="flex items-center">
              <Wifi className="w-4 h-4 mr-1" />
              Offline Mode
            </span>
            <span className="flex items-center">
              <Bell className="w-4 h-4 mr-1" />
              Push Notif
            </span>
            <span className="flex items-center">
              <Smartphone className="w-4 h-4 mr-1" />
              Install App
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
