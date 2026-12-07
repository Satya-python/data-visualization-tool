import csv
import random


MONTHS = (
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
)


def monthly_random_finances(min_value, max_value):
    """Return random income, expense, and savings for each month."""
    finances = []
    for month in MONTHS:
        income = random.randint(min_value, max_value)
        expense = random.randint(min_value, max_value)
        finances.append({
            "month": month,
            "income": income,
            "expense": expense,
            "savings": income - expense,
        })
    return finances


def read_non_negative_integer(prompt, default):
    """Read a non-negative whole number, using the default on blank input."""
    while True:
        value = input(prompt).strip()
        if not value:
            return default

        try:
            number = int(value)
        except ValueError:
            print("Please enter a whole number.")
            continue

        if number < 0:
            print("Please enter a non-negative whole number.")
            continue
        return number


def get_value_range():
    while True:
        min_value = read_non_negative_integer("Minimum value [10]: ", 10)
        max_value = read_non_negative_integer("Maximum value [5000]: ", 5000)
        if min_value > max_value:
            print("Minimum cannot be greater than maximum. Please try both again.")
            continue
        return min_value, max_value


def format_usd(amount):
    if amount < 0:
        return f"-${abs(amount):,.2f}"
    return f"${amount:,.2f}"


def print_report(finances):
    print()
    print(f"{'Month':<12}{'Income':>16}{'Expense':>16}{'Savings':>16}")
    print("-" * 60)
    for item in finances:
        print(
            f"{item['month']:<12}"
            f"{format_usd(item['income']):>16}"
            f"{format_usd(item['expense']):>16}"
            f"{format_usd(item['savings']):>16}"
        )

    total_income = sum(item["income"] for item in finances)
    total_expense = sum(item["expense"] for item in finances)
    total_savings = sum(item["savings"] for item in finances)
    highest_savings = max(item["savings"] for item in finances)
    lowest_savings = min(item["savings"] for item in finances)
    highest_months = ", ".join(
        item["month"] for item in finances if item["savings"] == highest_savings
    )
    lowest_months = ", ".join(
        item["month"] for item in finances if item["savings"] == lowest_savings
    )

    print()
    print(f"Total income:   {format_usd(total_income)}")
    print(f"Total expense:  {format_usd(total_expense)}")
    print(f"Total savings:  {format_usd(total_savings)}")
    print(f"Highest savings: {highest_months} ({format_usd(highest_savings)})")
    print(f"Lowest savings:  {lowest_months} ({format_usd(lowest_savings)})")


def save_csv(finances):
    with open("finances.csv", "w", newline="", encoding="utf-8") as csv_file:
        writer = csv.DictWriter(
            csv_file,
            fieldnames=("month", "income", "expense", "savings"),
        )
        writer.writeheader()
        writer.writerows(finances)


def main():
    min_value, max_value = get_value_range()
    finances = monthly_random_finances(min_value, max_value)
    print_report(finances)
    save_csv(finances)
    print("\nMonthly data saved to finances.csv.")


if __name__ == "__main__":
    main()
