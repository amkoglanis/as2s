import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import { API, getAuthHeaders } from '@/App';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2 } from 'lucide-react';

const CategoryDetail = ({ categoryName, onBack, user, setUser, loadData }) => {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAccounts();
  }, [categoryName]);

  const loadAccounts = async () => {
    try {
      const response = await axios.get(`${API}/accounts/category/${encodeURIComponent(categoryName)}`, { 
        headers: getAuthHeaders() 
      });
      setAccounts(response.data);
    } catch (error) {
      toast.error('Hesaplar yüklenemedi');
    }
  };

  const purchaseAccount = async (accountId) => {
    if (!window.confirm('Bu hesabı satın almak istediğinizden emin misiniz?')) return;
    setLoading(true);
    try {
      await axios.post(`${API}/accounts/purchase/${accountId}`, {}, { headers: getAuthHeaders() });
      toast.success('Hesap başarıyla satın alındı!');
      loadData();
      loadAccounts();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Satın alma başarısız');
    }
    setLoading(false);
  };

  return (
    <div>
      <div className="mb-6">
        <Button 
          variant="outline"
          className="border-white/20 text-white hover:bg-white/5 mb-4"
          onClick={onBack}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Kategorilere Dön
        </Button>
        <h2 className="text-2xl font-bold text-white">{categoryName}</h2>
        <p className="text-gray-400 mt-1">Toplam {accounts.length} adet hesap mevcut</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {accounts.map((account) => (
          <Card key={account.id} className="bg-white/5 border-white/10 text-white" data-testid={`account-${account.id}`}>
            <CardHeader>
              <CardTitle className="text-lg">Facebook Hesabı</CardTitle>
              <CardDescription className="text-gray-400">ID: {account.fb_id}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 mb-4">
                <p className="text-sm text-gray-400">Email: {account.email}</p>
                <p className="text-2xl font-bold text-red-500">{account.price} TL</p>
              </div>
              <Button 
                data-testid={`purchase-btn-${account.id}`}
                onClick={() => purchaseAccount(account.id)}
                disabled={loading || user.balance < account.price}
                className="w-full bg-red-600 hover:bg-red-700 text-white"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Satın Al'}
              </Button>
              {user.balance < account.price && (
                <p className="text-xs text-yellow-500 mt-2">Yetersiz bakiye</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default CategoryDetail;
