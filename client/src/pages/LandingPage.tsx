import { Navigate } from "react-router-dom";
import { AudienceSection } from "../components/landing/AudienceSection";
import { CTAFooter } from "../components/landing/CTAFooter";
import { FeaturesSection } from "../components/landing/FeaturesSection";
import { FlyerGallery } from "../components/landing/FlyerGallery";
import { HeroSection } from "../components/landing/HeroSection";
import { HowItWorksSection } from "../components/landing/HowItWorksSection";
import { Navbar } from "../components/landing/Navbar";
import { PricingFaqSection } from "../components/landing/PricingFaqSection";
import { TestimonialsSection } from "../components/landing/TestimonialsSection";
import { useAuth } from "../hooks/useAuth";
import { ROUTES } from "../lib/constants";
import { AuthStatusScreen } from "./auth/AuthStatusScreen";

export const LandingPage = () => {
	const { isLoaded, isSignedIn, userRole, isRoleLoading, roleError } =
		useAuth();

	if (!isLoaded) return <div>Loading...</div>;
	if (isSignedIn && (userRole === "OWNER" || userRole === "ADMIN")) {
		return <Navigate to={ROUTES.OWNER_DASHBOARD} replace />;
	}
	if (isSignedIn && userRole === "CUSTOMER") {
		return <Navigate to={ROUTES.CUSTOMER_HOME} replace />;
	}
	if (isSignedIn && roleError) {
		return (
			<AuthStatusScreen
				message=""
				error={roleError}
				errorTitle="Account verification failed"
			/>
		);
	}
	if (isSignedIn && (!userRole || isRoleLoading)) {
		return <AuthStatusScreen message="Verifying your account…" />;
	}

	return (
		<div className="theme-landing bg-white">
			<Navbar />
			<main>
				<HeroSection />
				<HowItWorksSection />
				<FeaturesSection />
				<AudienceSection />
				<FlyerGallery />
				<TestimonialsSection />
				<PricingFaqSection />
			</main>
			<CTAFooter />
		</div>
	);
};
