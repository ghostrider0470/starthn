using Api.DTOs.Contact;
using FluentValidation;

namespace Api.Validation.Contact;

public class ContactRequestValidator : AbstractValidator<ContactRequest>
{
    public ContactRequestValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        // Only virtual-office enquiries may use a phone instead of email.
        RuleFor(x => x.Email).NotEmpty()
            .When(x => x.Subject != "virtual-office" || string.IsNullOrWhiteSpace(x.Phone));
        RuleFor(x => x.Email).EmailAddress().MaximumLength(320)
            .When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Phone).MaximumLength(50)
            .Matches(@"^\+?[\d\s()/-]+$")
            .Must(phone => phone != null && phone.Count(char.IsDigit) is >= 7 and <= 15)
            .When(x => !string.IsNullOrWhiteSpace(x.Phone));
        RuleFor(x => x.Company).MaximumLength(200).When(x => x.Company != null);
        RuleFor(x => x.Subject).NotEmpty().MaximumLength(300);
        RuleFor(x => x.Message).NotEmpty().MaximumLength(5000);
        RuleFor(x => x.TurnstileToken).NotEmpty();
    }
}
