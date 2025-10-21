import React, { useState } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Facebook, Zap, Shield, TrendingUp, Check, Star, Package } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const Landing = ({ setUser }) => {
  const [showAuth, setShowAuth] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    telegram_username: '',
    whatsapp_number: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const response = await axios.post(`${API}${endpoint}`, formData);
      localStorage.setItem('token', response.data.token);
      setUser(response.data.user);
      toast.success(isLogin ? 'Giriş başarılı!' : 'Kayıt başarılı!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Bir hata oluştu');
    }
  };

  const features = [
    { icon: <Zap className="w-8 h-8" />, title: 'Hızlı Teslimat', desc: 'Anında hesap teslimi' },
    { icon: <Shield className="w-8 h-8" />, title: 'Güvenli Ödeme', desc: 'USDT ile güvenli ödeme' },
    { icon: <TrendingUp className="w-8 h-8" />, title: '7/24 Destek', desc: 'Her zaman yanınızdayız' }
  ];

  const testimonials = [
    { name: 'Ahmet Y.', text: 'Hesaplar çok kaliteli ve hızlı teslimat. Kesinlikle tavsiye ederim!' },
    { name: 'Fatma K.', text: 'Reklam yönetimi çok kolay. Profesyonel bir platform.' },
    { name: 'Mehmet D.', text: 'Müşteri desteği harika, her sorunumda yardımcı oldular.' }
  ];

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-black/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-red-600 rounded-xl flex items-center justify-center">
                <Facebook className="w-7 h-7 text-white" />
              </div>
              <span className="text-2xl font-bold text-white">PlatooN</span>
            </div>
            <Button 
              data-testid="header-login-btn"
              onClick={() => { setShowAuth(true); setIsLogin(true); }}
              className="bg-red-600 hover:bg-red-700 text-white px-8 rounded-full"
            >
              Giriş Yap
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative px-4 py-20 overflow-hidden">
        <div className="max-w-7xl mx-auto text-center">
          <div className="mb-4">
            <span className="inline-block px-4 py-2 bg-red-600/20 border border-red-600/50 rounded-full text-red-500 text-sm font-semibold">
              Hoş Geldiniz
            </span>
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white mb-6">
            Kaliteli Çözümler
            <br />
            <span className="text-red-600">İçin Doğru Adres</span>
          </h1>
          <p className="text-lg text-gray-400 mb-12 max-w-3xl mx-auto">
            Reklam hesabını al, <span className="text-red-500 font-semibold">AI destekli otomasyonumuzla</span> reklama anında gir!
            <br />
            Modern teknoloji ve güvenilir hizmet anlayışıyla yanınızdayız.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              data-testid="hero-get-started-btn"
              onClick={() => { setShowAuth(true); setIsLogin(false); }}
              size="lg"
              className="bg-red-600 hover:bg-red-700 text-white text-lg px-10 py-6 h-auto rounded-full"
            >
              Hemen Başla
            </Button>
            <Button 
              data-testid="hero-contact-btn"
              size="lg"
              variant="outline"
              className="border-2 border-white/30 text-white hover:bg-white/5 text-lg px-10 py-6 h-auto rounded-full"
              onClick={() => window.open('https://wa.me/995599325253', '_blank')}
            >
              Bize Ulaşın
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4 bg-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="text-center p-8 bg-black border border-white/10 rounded-2xl hover:border-red-500/50 transition-all"
                data-testid={`feature-card-${index}`}
              >
                <div className="w-16 h-16 bg-red-600/10 rounded-2xl flex items-center justify-center text-red-500 mb-4 mx-auto">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{feature.title}</h3>
                <p className="text-gray-400">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Continue Exploring Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-sm text-gray-500 mb-2">Keşfetmeye Devam Edin</p>
            <h2 className="text-4xl font-bold text-white mb-3">En Çok Tercih Edilenler</h2>
            <p className="text-gray-400">Müşterilerimizin en çok tercih ettiği hesap kategorileri</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="bg-white/5 border-white/10 text-white hover:border-red-500/50 transition-all group">
              <CardHeader>
                <div className="w-full h-48 bg-gradient-to-br from-red-600/20 to-red-900/20 rounded-lg flex items-center justify-center mb-4">
                  <Package className="w-20 h-20 text-red-500" />
                </div>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">50 Dolar Limitli</CardTitle>
                    <CardDescription className="text-gray-400">Facebook Hesapları</CardDescription>
                  </div>
                  <Badge className="bg-green-500/20 text-green-500 text-xs">Stokta</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-red-500 mb-4">250₺</p>
                <Button 
                  onClick={() => { setShowAuth(true); setIsLogin(false); }}
                  className="w-full bg-red-600 hover:bg-red-700 text-white rounded-full"
                >
                  Detayları Gör
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-white/5 border-white/10 text-white hover:border-red-500/50 transition-all group">
              <CardHeader>
                <div className="w-full h-48 bg-gradient-to-br from-red-600/20 to-red-900/20 rounded-lg flex items-center justify-center mb-4">
                  <Package className="w-20 h-20 text-red-500" />
                </div>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">100 Dolar Limitli</CardTitle>
                    <CardDescription className="text-gray-400">Facebook Hesapları</CardDescription>
                  </div>
                  <Badge className="bg-green-500/20 text-green-500 text-xs">Stokta</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-red-500 mb-4">500₺</p>
                <Button 
                  onClick={() => { setShowAuth(true); setIsLogin(false); }}
                  className="w-full bg-red-600 hover:bg-red-700 text-white rounded-full"
                >
                  Detayları Gör
                </Button>
              </CardContent>
            </Card>

            <Card className="bg-white/5 border-white/10 text-white hover:border-red-500/50 transition-all group">
              <CardHeader>
                <div className="w-full h-48 bg-gradient-to-br from-red-600/20 to-red-900/20 rounded-lg flex items-center justify-center mb-4">
                  <Package className="w-20 h-20 text-red-500" />
                </div>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl">250 Dolar Limitli</CardTitle>
                    <CardDescription className="text-gray-400">Facebook Hesapları</CardDescription>
                  </div>
                  <Badge className="bg-green-500/20 text-green-500 text-xs">Stokta</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold text-red-500 mb-4">1,250₺</p>
                <Button 
                  onClick={() => { setShowAuth(true); setIsLogin(false); }}
                  className="w-full bg-red-600 hover:bg-red-700 text-white rounded-full"
                >
                  Detayları Gör
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="text-center mt-12">
            <Button 
              onClick={() => { setShowAuth(true); setIsLogin(false); }}
              size="lg"
              className="bg-red-600 hover:bg-red-700 text-white px-12 rounded-full"
            >
              Tüm Hesapları Görüntüle
            </Button>
          </div>
        </div>
      </section>

      {/* Corporate Section */}
      <section className="py-20 px-4 bg-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-sm text-red-500 font-semibold mb-2">Kurumsal Çözümler</p>
            <h2 className="text-4xl font-bold text-white mb-3">Firmalar İçin Özel Çözümler</h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              İşletmeniz için toplu hesap siparişi ve özel fiyatlandırma ile profesyonel reklam yönetimi hizmetleri sunuyoruz
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
            <div className="text-center p-6">
              <div className="w-12 h-12 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Check className="w-6 h-6 text-red-500" />
              </div>
              <h4 className="text-white font-semibold mb-2">Özel Fiyatlandırma</h4>
              <p className="text-sm text-gray-400">Toplu siparişlerde indirimli fiyatlar</p>
            </div>
            <div className="text-center p-6">
              <div className="w-12 h-12 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Zap className="w-6 h-6 text-red-500" />
              </div>
              <h4 className="text-white font-semibold mb-2">Hızlı Teslimat</h4>
              <p className="text-sm text-gray-400">Öncelikli teslim</p>
            </div>
            <div className="text-center p-6">
              <div className="w-12 h-12 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <Shield className="w-6 h-6 text-red-500" />
              </div>
              <h4 className="text-white font-semibold mb-2">Kalite Garantisi</h4>
              <p className="text-sm text-gray-400">Profesyonel kalite</p>
            </div>
            <div className="text-center p-6">
              <div className="w-12 h-12 bg-red-600/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <TrendingUp className="w-6 h-6 text-red-500" />
              </div>
              <h4 className="text-white font-semibold mb-2">Özel Destek</h4>
              <p className="text-sm text-gray-400">Kurumsal müşteri temsilcisi</p>
            </div>
          </div>

          <div className="bg-black border border-red-600/30 rounded-3xl p-12 text-center">
            <h3 className="text-3xl font-bold text-white mb-4">İşletmeniz İçin Özel Teklif Alın</h3>
            <p className="text-gray-400 mb-8 max-w-2xl mx-auto">
              Toplu hesap ihtiyaçlarınız için özel fiyat teklifi ve danışmanlık hizmeti
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                size="lg"
                className="bg-red-600 hover:bg-red-700 text-white px-8 rounded-full"
                onClick={() => window.open('https://wa.me/995599325253?text=Merhaba, kurumsal satış hakkında bilgi almak istiyorum.', '_blank')}
              >
                Kurumsal Satış
              </Button>
              <Button 
                size="lg"
                variant="outline"
                className="border-2 border-white/30 text-white hover:bg-white/5 px-8 rounded-full"
                onClick={() => window.open('tel:+995599325253', '_blank')}
              >
                Hemen Arayın
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-3">Müşteri Yorumları</h2>
            <p className="text-gray-400">Müşterilerimizin bizim hakkımızdaki düşünceleri</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <Card key={index} className="bg-white/5 border-white/10 text-white">
                <CardContent className="pt-6">
                  <div className="flex gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-5 h-5 fill-red-500 text-red-500" />
                    ))}
                  </div>
                  <p className="text-gray-300 mb-6 italic">"{testimonial.text}"</p>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center text-white font-bold">
                      {testimonial.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-semibold text-white">{testimonial.name}</p>
                      <p className="text-sm text-gray-400">Müşteri</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-20 px-4 border-t border-white/10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Hemen Başlayın</h2>
          <p className="text-gray-400 mb-8">
            Profesyonel Facebook reklam hesapları ile işinizi büyütün
          </p>
          <Button 
            onClick={() => { setShowAuth(true); setIsLogin(false); }}
            size="lg"
            className="bg-red-600 hover:bg-red-700 text-white text-lg px-12 py-6 h-auto rounded-full"
          >
            Ücretsiz Kayıt Ol
          </Button>
        </div>
      </section>

      {/* WhatsApp Button */}
      <a
        href="https://wa.me/995599325253"
        target="_blank"
        rel="noopener noreferrer"
        data-testid="whatsapp-button"
        className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-green-500 hover:bg-green-600 rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform"
      >
        <svg className="w-9 h-9 text-white" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.890-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
        </svg>
      </a>

      {/* Auth Modal */}
      <Dialog open={showAuth} onOpenChange={setShowAuth}>
        <DialogContent className="bg-black border border-white/20 text-white max-w-md" data-testid="auth-dialog">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              {isLogin ? 'Giriş Yap' : 'Kayıt Ol'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-4">
            {!isLogin && (
              <>
                <div>
                  <Label htmlFor="full_name" className="text-gray-300">Ad Soyad</Label>
                  <Input
                    id="full_name"
                    data-testid="register-fullname-input"
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    className="bg-white/5 border-white/20 text-white mt-2"
                  />
                </div>
                <div>
                  <Label htmlFor="telegram_username" className="text-gray-300">Telegram Kullanıcı Adı (Opsiyonel)</Label>
                  <Input
                    id="telegram_username"
                    data-testid="register-telegram-input"
                    type="text"
                    value={formData.telegram_username}
                    onChange={(e) => setFormData({ ...formData, telegram_username: e.target.value })}
                    className="bg-white/5 border-white/20 text-white mt-2"
                    placeholder="@kullaniciadi"
                  />
                </div>
                <div>
                  <Label htmlFor="whatsapp_number" className="text-gray-300">WhatsApp Telefon (Opsiyonel)</Label>
                  <Input
                    id="whatsapp_number"
                    data-testid="register-whatsapp-input"
                    type="tel"
                    value={formData.whatsapp_number}
                    onChange={(e) => setFormData({ ...formData, whatsapp_number: e.target.value })}
                    className="bg-white/5 border-white/20 text-white mt-2"
                    placeholder="+90..."
                  />
                </div>
              </>
            )}
            <div>
              <Label htmlFor="email" className="text-gray-300">Email</Label>
              <Input
                id="email"
                data-testid={isLogin ? "login-email-input" : "register-email-input"}
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
              />
            </div>
            <div>
              <Label htmlFor="password" className="text-gray-300">Şifre</Label>
              <Input
                id="password"
                data-testid={isLogin ? "login-password-input" : "register-password-input"}
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="bg-white/5 border-white/20 text-white mt-2"
              />
            </div>
            <Button 
              data-testid={isLogin ? "login-submit-btn" : "register-submit-btn"}
              type="submit" 
              className="w-full bg-red-600 hover:bg-red-700 text-white rounded-full"
            >
              {isLogin ? 'Giriş Yap' : 'Kayıt Ol'}
            </Button>
            <div className="text-center text-sm">
              <button
                type="button"
                data-testid="toggle-auth-mode-btn"
                onClick={() => setIsLogin(!isLogin)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                {isLogin ? 'Hesabınız yok mu? Kayıt olun' : 'Zaten hesabınız var mı? Giriş yapın'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Landing;