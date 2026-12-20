import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const sendOtp      = (data)              => axios.post(`${API}/send-otp`, data);
export const getCities     = ()                  => axios.get(`${API}/cities`);
export const forgotPassword = (data)             => axios.post(`${API}/forgot-password`, data);
export const resetPassword  = (data)             => axios.post(`${API}/reset-password`, data);
export const signupUser   = (data)              => axios.post(`${API}/signup`, data);
export const loginUser    = (data)              => axios.post(`${API}/login`, data);
export const searchTransport = (source, destination, type) =>
  axios.get(`${API}/search`, { params: { source, destination, type } });
export const getSeats       = (id, date)        => axios.get(`${API}/seats/${id}`, { params: { date } });
export const bookTickets    = (data)            => axios.post(`${API}/book`, data);
export const cancelBooking  = (data)            => axios.post(`${API}/cancel`, data);
export const getUserBookings = (userId)         => axios.get(`${API}/bookings/${userId}`);