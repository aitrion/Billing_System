export function validateCustomer(customer) {
  const errors = {};
  if (!customer.name?.trim()) errors.name = 'Customer name is required.';
  if (!customer.mobile?.trim()) {
    errors.mobile = 'Mobile number is required.';
  } else if (!/^\+?[0-9() -]{7,18}$/.test(customer.mobile.trim())) {
    errors.mobile = 'Enter a valid mobile number.';
  }
  return errors;
}

export function validateProducts(products) {
  const errors = {};
  if (!products.length) {
    errors.products = 'Add at least one product.';
  } else {
    products.forEach((product) => {
      if (!product.name?.trim()) errors[`name-${product.id}`] = 'Product name is required.';
      if (Number(product.quantity) <= 0) errors[`quantity-${product.id}`] = 'Quantity must be greater than zero.';
      if (Number(product.price) < 0) errors[`price-${product.id}`] = 'Price cannot be negative.';
    });
  }
  return errors;
}
