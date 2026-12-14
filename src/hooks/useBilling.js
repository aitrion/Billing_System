import { useMemo, useState } from 'react';
import { calculateBill } from '../utils/calculations';

export function useBilling(initialProducts = [], initialDiscount = 0, initialDiscountType = 'fixed') {
  const [products, setProducts] = useState(initialProducts);
  const [discount, setDiscount] = useState(initialDiscount);
  const [discountType, setDiscountType] = useState(initialDiscountType);

  const totals = useMemo(
    () => calculateBill(products, discount, discountType),
    [products, discount, discountType],
  );

  const addProduct = () => {
    setProducts((current) => [...current, {
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      name: '', quantity: 0, price: 0,
    }]);
  };

  const updateProduct = (id, field, value) => {
    setProducts((current) => current.map((product) => product.id === id ? { ...product, [field]: value } : product));
  };

  const removeProduct = (id) => {
    setProducts((current) => current.filter((product) => product.id !== id));
  };

  return {
    products,
    setProducts,
    discount,
    discountType,
    setDiscount,
    setDiscountType,
    totals,
    addProduct,
    updateProduct,
    removeProduct,
  };
}
