import Navbar from '@/app/components/Navbar';
import HeroSection from '@/app/components/HeroSection';
import ProductPortfolio from '@/app/components/ProductPortfolio';
import ServicesGrid from '@/app/components/ServicesGrid';
import StatsCounter from '@/app/components/StatsCounter';
import CTASection from '@/app/components/CTASection';
import Footer from '@/app/components/Footer';
import products from '@/app/data/products.json';

const projects = products.map((product) => ({
  slug: product.slug,
  name: product.name,
  tagline: product.cardTagline,
  image: product.bannerImage ?? product.thumbnail ?? product.image,
  platform: product.browserAddress ? 'Web' as const : 'Mobile' as const,
  banner: Boolean(product.bannerImage),
}));

export default function Home() {
  return (
    <>
      <Navbar />
      <main id="main-content">
        <HeroSection />
        <ProductPortfolio projects={projects} />
        <StatsCounter />
        <ServicesGrid />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}
