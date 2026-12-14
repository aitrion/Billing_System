export function validateCustomer(customer) {
  const errors = {};
  if (!customer.name?.trim()) errors.name = 'Customer name is required.';
  if (!customer.mobile?.trim()) {
    errors.mobile = 'Mobile number is required.';
  } else if (!/^\d{10}$/.test(customer.mobile)) {
    errors.mobile = 'Mobile number must contain exactly 10 digits.';
  }
  return errors;
}

export function validateSettings(settings) {
  const errors = {};
  if (!settings.shopName?.trim()) errors.shopName = 'Shop name is required.';
  if (!settings.shopMobile?.trim()) {
    errors.shopMobile = 'Shop mobile number is required.';
  } else if (!/^\d{10}$/.test(settings.shopMobile)) {
    errors.shopMobile = 'Enter a mobile number containing exactly 10 digits.';
  }
  if (!settings.shopAddress?.trim()) errors.shopAddress = 'Shop address is required.';
  return errors;
}

export function validateProducts(products) {
  const errors = {};
  if (!products.length) {
    errors.products = 'Add at least one product.';
  } else {
    products.forEach((product) => {
      if (!product.name?.trim()) errors[`name-${product.id}`] = 'Product name is required.';
      const quantity = Number(product.quantity);
      const price = Number(product.price);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        errors[`quantity-${product.id}`] = 'Quantity cannot be zero or negative.'
      }
      if (!Number.isFinite(price) || price < 0) errors[`price-${product.id}`] = 'Price cannot be negative.';
    });
  }
  return errors;
}
