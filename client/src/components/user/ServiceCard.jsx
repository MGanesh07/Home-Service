const ServiceCard = ({ service, onBook }) => {
  return (
    <div className="service-card" onClick={() => onBook(service)} id={`service-${service._id}`}>
      <span className="service-card-category">{service.category}</span>
      <span className="service-card-icon">{service.icon}</span>
      <div className="service-card-name">{service.name}</div>
      <div className="service-card-price">Starting ₹{service.basePrice}</div>
      <div className="service-card-duration">⏱ {service.estimatedDuration}</div>
    </div>
  );
};

export default ServiceCard;
