import Courier from '../models/Courier.js';

export async function listCouriers(req, res, next) {
  try {
    const filter = { isActive: true };
    if (req.query.popular === 'true') {
      filter.isPopular = true;
    }
    const couriers = await Courier.find(filter)
      .sort({ isPopular: -1, name: 1 })
      .lean();

    return res.json({
      success: true,
      couriers,
    });
  } catch (err) {
    return next(err);
  }
}
