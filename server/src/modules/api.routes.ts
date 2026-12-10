import { Router } from 'express';
import identityRoutes from './identity/identity.routes';
import qrRoutes from './qr/qr.routes';
import socialRoutes from './social/social.routes';
import rewardsRoutes from './rewards/rewards.routes';
import walletRoutes from './wallet/wallet.routes';
import businessRoutes from './business/business.routes';
import redemptionRoutes from './redemptions/redemptions.routes';
import settlementRoutes from './settlements/settlements.routes';
import businessProfileRoutes from './business-profile/business-profile.routes';
import flyerRoutes from './flyer/flyer.routes';
import couponRoutes from './coupons/coupons.routes';
import subscriptionRoutes from './payments/payments.routes';
import reviewRoutes from './reviews/reviews.routes';
import engagementRoutes from './engagement/engagement.routes';

const apiRoutes = Router();

// Placeholder routes
apiRoutes.get('/health', (req, res) => {
  res.status(200).json({ success: true, data: { status: 'api ok' }, error: null });
});

apiRoutes.use('/identity', identityRoutes);
apiRoutes.use('/businesses', businessRoutes);
apiRoutes.use('/qr', qrRoutes);
apiRoutes.use('/social', socialRoutes);
apiRoutes.use('/rewards', rewardsRoutes);
apiRoutes.use('/wallet', walletRoutes);
apiRoutes.use('/redemptions', redemptionRoutes);
apiRoutes.use('/settlements', settlementRoutes);
apiRoutes.use('/business-profile', businessProfileRoutes);
apiRoutes.use('/flyers', flyerRoutes);
apiRoutes.use('/coupons', couponRoutes);
apiRoutes.use('/subscription', subscriptionRoutes);
apiRoutes.use('/reviews', reviewRoutes);
// Follows, the customer feed and public shop pages: /shops, /follows, /feed, /followers.
apiRoutes.use(engagementRoutes);

export default apiRoutes;
