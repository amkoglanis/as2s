import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import axios from 'axios';
import { API, getAuthHeaders } from '@/App';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChevronRight, Package, Loader2 } from 'lucide-react';

const AccountCategories = ({ onSelectCategory, user }) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      const response = await axios.get(`${API}/accounts/categories`, { headers: getAuthHeaders() });
      setCategories(response.data);
    } catch (error) {
      toast.error('Kategoriler yüklenemedi');
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {categories.map((category) => (
        <Card 
          key={category.category_name} 
          className="bg-white/5 border-white/10 text-white hover:border-red-500/50 transition-all cursor-pointer"
          data-testid={`category-${category.category_name}`}
          onClick={() => onSelectCategory(category.category_name)}
        >
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-red-600/20 rounded-xl flex items-center justify-center">
                  <Package className="w-6 h-6 text-red-500" />
                </div>
                <div>
                  <CardTitle className="text-lg">{category.category_name}</CardTitle>
                  <CardDescription className="text-gray-400">Stok: {category.stock} adet</CardDescription>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex justify-between items-center">
              <span className="text-2xl font-bold text-red-500">{category.price} TL</span>
              <Button 
                size="sm"
                className="bg-red-600 hover:bg-red-700 text-white"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCategory(category.category_name);
                }}
              >
                Görüntüle
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
      {categories.length === 0 && (
        <div className="col-span-full text-center py-12 text-gray-400">
          Şu anda satışta hesap kategorisi bulunmamaktadır.
        </div>
      )}
    </div>
  );
};

export default AccountCategories;
